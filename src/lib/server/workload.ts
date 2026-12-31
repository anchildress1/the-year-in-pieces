type Identity =
  | { provider: "Gemini" }
  | {
      provider: "Claude";
      organization_id: string;
      workspace_id: string;
      federation_rule_id: string;
      service_account_id: string;
    }
  | {
      provider: "Codex";
      identity_provider_id: string;
      service_account_id: string;
    };

const metadata =
  "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/";

async function issue(target: Identity, fetcher: typeof fetch) {
  const signal = AbortSignal.timeout(8000);
  const { provider, ...mapping } = target;
  const claude = provider === "Claude";
  const audience = claude
    ? "https://api.anthropic.com"
    : "https://api.openai.com/v1/the-year-in-pieces";
  const path =
    provider === "Gemini"
      ? "token"
      : "identity?format=full&audience=" + encodeURIComponent(audience);
  const started = Date.now();
  let response = await fetcher(metadata + path, {
    headers: { "Metadata-Flavor": "Google" },
    redirect: "error",
    signal,
  });
  if (!response.ok) throw new Error("Metadata returned " + response.status);

  if (provider !== "Gemini") {
    const jwt = (await response.text()).trim();
    if (!jwt) throw new Error("Empty identity token");
    const url = claude
      ? "https://api.anthropic.com/v1/oauth/token"
      : "https://auth.openai.com/oauth/token";
    const grant = claude
      ? {
          grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
          assertion: jwt,
        }
      : {
          grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
          subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
          subject_token: jwt,
        };
    response = await fetcher(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...mapping, ...grant }),
      redirect: "error",
      signal,
    });
    if (!response.ok)
      throw new Error("Token exchange returned " + response.status);
  }
  const data = await response.json().catch(() => null);
  if (
    typeof data?.access_token !== "string" ||
    !data.access_token.trim() ||
    !Number.isFinite(data.expires_in) ||
    data.expires_in <= 0
  ) {
    throw new Error("Invalid access token");
  }
  return {
    token: data.access_token as string,
    renewAt: started + (data.expires_in - 60) * 1000,
  };
}

// One pending exchange per provider keeps concurrent requests from racing on refresh.
export function workloadToken(target: Identity, fetcher = globalThis.fetch) {
  let pending: ReturnType<typeof issue> | undefined;
  let cached: Awaited<ReturnType<typeof issue>> | undefined;
  return async () => {
    if (cached && Date.now() < cached.renewAt) return cached.token;
    pending ??= issue(target, fetcher).finally(() => {
      pending = undefined;
    });
    cached = await pending;
    return cached.token;
  };
}

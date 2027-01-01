type FederatedIdentity =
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

type Identity = { provider: "Gemini" } | FederatedIdentity;

const metadata =
  "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/";

const federation: Record<
  FederatedIdentity["provider"],
  {
    audience: string;
    endpoint: string;
    grant: (jwt: string) => Record<string, string>;
  }
> = {
  Claude: {
    audience: "https://api.anthropic.com",
    endpoint: "https://api.anthropic.com/v1/oauth/token",
    grant: (assertion) => ({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  },
  Codex: {
    audience: "https://api.openai.com/v1/the-year-in-pieces",
    endpoint: "https://auth.openai.com/oauth/token",
    grant: (subject_token) => ({
      grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
      subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
      subject_token,
    }),
  },
};

async function fetchMetadata(
  path: string,
  fetcher: typeof fetch,
  signal: AbortSignal,
) {
  const response = await fetcher(metadata + path, {
    headers: { "Metadata-Flavor": "Google" },
    redirect: "error",
    signal,
  });
  if (!response.ok) throw new Error("Metadata returned " + response.status);
  return response;
}

async function parseToken(response: Response, started: number) {
  const data = await response.json().catch(() => null);
  const token =
    typeof data?.access_token === "string" ? data.access_token.trim() : "";
  if (!token || !Number.isFinite(data.expires_in) || data.expires_in <= 0) {
    throw new Error("Invalid access token");
  }
  return {
    token,
    renewAt: started + (data.expires_in - 60) * 1000,
  };
}

async function issue(target: Identity, fetcher: typeof fetch) {
  const signal = AbortSignal.timeout(8000);
  const started = Date.now();
  if (target.provider === "Gemini") {
    return parseToken(await fetchMetadata("token", fetcher, signal), started);
  }
  const { provider, ...mapping } = target;
  const spec = federation[provider];
  const assertion = await fetchMetadata(
    "identity?format=full&audience=" + encodeURIComponent(spec.audience),
    fetcher,
    signal,
  );
  const jwt = (await assertion.text()).trim();
  if (!jwt) throw new Error("Empty identity token");
  const exchanged = await fetcher(spec.endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...mapping, ...spec.grant(jwt) }),
    redirect: "error",
    signal,
  });
  if (!exchanged.ok)
    throw new Error("Token exchange returned " + exchanged.status);
  return parseToken(exchanged, started);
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

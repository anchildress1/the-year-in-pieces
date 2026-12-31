import { expect, test, vi } from "vitest";
import { workloadToken } from "../src/lib/server/workload";

const google = { provider: "Gemini" } as const;
const claude = {
  provider: "Claude",
  organization_id: "org",
  workspace_id: "workspace",
  federation_rule_id: "rule",
  service_account_id: "claude-account",
} as const;
const codex = {
  provider: "Codex",
  identity_provider_id: "provider",
  service_account_id: "openai-account",
} as const;

function token(value: string, lifetime = 3600) {
  return Response.json({ access_token: value, expires_in: lifetime });
}

test("Gemini uses the attached account and concurrent calls share one renewal", async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(token("original"))
    .mockResolvedValueOnce(token("renewed"));
  const get = workloadToken(google, fetch);
  const clock = vi.spyOn(Date, "now").mockReturnValue(0);
  try {
    expect(await Promise.all([get(), get()])).toEqual(["original", "original"]);
    expect(await get()).toBe("original");
    expect(fetch).toHaveBeenCalledOnce();
    const [url, request] = fetch.mock.calls[0];
    expect(String(url)).toMatch(/\/default\/token$/);
    expect(new Headers(request?.headers).get("metadata-flavor")).toBe("Google");
    expect(request?.redirect).toBe("error");
    clock.mockReturnValue(3_550_000);
    expect(await get()).toBe("renewed");
  } finally {
    clock.mockRestore();
  }
});

test.each([
  [
    claude,
    "https://api.anthropic.com",
    "https://api.anthropic.com/v1/oauth/token",
  ],
  [
    codex,
    "https://api.openai.com/v1/the-year-in-pieces",
    "https://auth.openai.com/oauth/token",
  ],
] as const)(
  "exchanges only the intended audience for $provider",
  async (target, audience, endpoint) => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(new Response("signed.identity.token"))
      .mockResolvedValueOnce(token("scoped"));
    expect(await workloadToken(target, fetch)()).toBe("scoped");
    const [metadata, exchange] = fetch.mock.calls;
    const url = new URL(String(metadata[0]));
    expect(url.searchParams.get("audience")).toBe(audience);
    expect(exchange[0]).toBe(endpoint);
    expect(exchange[1]?.redirect).toBe("error");
    const body = JSON.parse(String(exchange[1]?.body));
    const { provider, ...mapping } = target;
    if (provider === "Claude") {
      expect(url.searchParams.get("format")).toBe("full");
      expect(body).toEqual({
        ...mapping,
        assertion: "signed.identity.token",
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      });
    } else {
      expect(body).toEqual({
        ...mapping,
        subject_token: "signed.identity.token",
        grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
        subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
      });
    }
  },
);

test("a metadata error never reaches a provider or poisons the next attempt", async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(new Response("private details", { status: 403 }))
    .mockResolvedValueOnce(new Response(""))
    .mockResolvedValueOnce(new Response("assertion"))
    .mockResolvedValueOnce(new Response("private details", { status: 401 }));
  const get = workloadToken(claude, fetch);
  await expect(get()).rejects.toThrow("Metadata returned 403");
  await expect(get()).rejects.toThrow("Empty identity token");
  await expect(get()).rejects.toThrow("Token exchange returned 401");
  expect(fetch).toHaveBeenCalledTimes(4);
});

test.each([
  null,
  {},
  { access_token: "", expires_in: 3600 },
  { access_token: "opaque", expires_in: 0 },
])("rejects invalid Google credentials", async (body) => {
  const get = workloadToken(google, async () => Response.json(body));
  await expect(get()).rejects.toThrow("Invalid access token");
});

test("non-JSON exchange failures stay private and the next request retries", async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(new Response("first"))
    .mockResolvedValueOnce(new Response("private proxy diagnostic"))
    .mockResolvedValueOnce(new Response("second"))
    .mockResolvedValueOnce(token("recovered"));
  const get = workloadToken(codex, fetch);
  await expect(get()).rejects.toThrow("Invalid access token");
  expect(await get()).toBe("recovered");
});

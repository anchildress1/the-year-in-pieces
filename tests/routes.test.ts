import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { RequestEvent } from "@sveltejs/kit";
import { POST as guide } from "../src/routes/api/caretaker/+server";
import { POST as interview } from "../src/routes/api/witness/+server";
import { POST as verdict } from "../src/routes/api/verdict/+server";

const env = vi.hoisted(() => ({
  CLOUD_RUN_PROJECT: "fixture",
  GEMINI_MODEL: "guide",
  ANTHROPIC_ORGANIZATION_ID: "organization",
  ANTHROPIC_WORKSPACE_ID: "workspace",
  ANTHROPIC_FEDERATION_RULE_ID: "rule",
  ANTHROPIC_SERVICE_ACCOUNT_ID: "claude-account",
  ANTHROPIC_MODEL: "claude-model",
  OPENAI_IDENTITY_PROVIDER_ID: "identity-provider",
  OPENAI_SERVICE_ACCOUNT_ID: "codex-account",
  OPENAI_MODEL: "codex-model",
}));

const nextToken = vi.hoisted(() =>
  vi.fn(async ({ provider }: { provider: string }) => provider + "-token"),
);

vi.mock("$app/env/private", () => env);
vi.mock("../src/lib/server/workload", () => ({
  workloadToken: (target: { provider: string }) => () => nextToken(target),
}));

beforeEach(() => {
  nextToken.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function mockServerFetch() {
  const fetch = vi.fn<typeof globalThis.fetch>();
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function event<T extends RequestEvent>(
  body: unknown,
  fetch: typeof globalThis.fetch = vi.fn(),
): T {
  const request = new Request("http://localhost/", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return { request, fetch } as T;
}

const visit = {
  question: "Where next?",
  room: "gallery",
  actions: [
    { type: "enter", room: "gallery" },
    { type: "inspect", clue: "note" },
    { type: "proof", clue: "note" },
  ],
  game: { entries: [{ id: "note", place: "proof" }] },
  history: [
    { role: "user", text: " What is this? " },
    { role: "model", text: "A note." },
  ],
};

test("the guide gets the conversation and only the evidence the player found", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
    Response.json({
      candidates: [
        {
          content: {
            parts: [
              {
                text: "Check the journal. Why trust the masks? Third sentence.",
              },
            ],
          },
        },
      ],
    }),
  );
  const response = await guide(event(visit, fetch));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    reply: "Check the journal. Why trust the masks?",
  });
  expect(String(fetch.mock.calls[0][0])).toBe(
    "https://aiplatform.googleapis.com/v1/projects/fixture/locations/global/publishers/google/models/guide:generateContent",
  );
  expect(nextToken).toHaveBeenCalledExactlyOnceWith({ provider: "Gemini" });
  expect(
    new Headers(fetch.mock.calls[0][1]?.headers).get("authorization"),
  ).toBe("Bearer Gemini-token");
  const { contents } = JSON.parse(String(fetch.mock.calls[0][1]?.body));
  expect(contents[0]).toEqual({
    role: "user",
    parts: [{ text: "What is this?" }],
  });
  expect(contents[1]).toEqual({ role: "model", parts: [{ text: "A note." }] });
  expect(contents[2].role).toBe("user");
  expect(contents[2].parts[1]).toEqual({ text: visit.question });
  const state = JSON.parse(contents[2].parts[0].text);
  expect(state.actions).toEqual(visit.actions);
  expect(state.evidence).toHaveLength(1);
  expect(state.evidence[0]).toMatchObject({ place: "proof" });
  expect(state.verdict).toBeUndefined();
});

test("the guide can discuss a repeatedly inspected clue before it is filed", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
    Response.json({
      candidates: [{ content: { parts: [{ text: "Again?" }] } }],
    }),
  );
  const actions = Array(10).fill({ type: "inspect", clue: "journal" });
  const response = await guide(
    event({ ...visit, actions, history: [], game: { entries: [] } }, fetch),
  );
  expect(response.status).toBe(200);
  const { contents } = JSON.parse(String(fetch.mock.calls[0][1]?.body));
  const state = JSON.parse(contents[0].parts[0].text);
  expect(state.actions).toEqual(actions);
  expect(state.evidence).toMatchObject([
    { id: "journal", place: "unfiled", title: "The casting journal" },
  ]);
});

test("invalid visits never reach the provider", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>();
  const [user, model] = visit.history;
  for (const invalid of [
    null,
    { ...visit, history: [model, user] },
    { ...visit, history: [user] },
    { ...visit, history: [user, null] },
    { ...visit, room: "unknown" },
    { ...visit, actions: [null] },
    { ...visit, actions: Array(11).fill(visit.actions[0]) },
    { ...visit, actions: [{ type: "enter", room: "constructor" }] },
    { ...visit, actions: [{ type: "inspect", clue: "invented" }] },
    {
      ...visit,
      actions: [{ type: "ask", witness: "Claude", question: "private" }],
    },
    { ...visit, actions: [{ type: "ask", witness: "Gemini" }] },
    { ...visit, actions: [{ type: "erase", clue: "note" }] },
    { ...visit, nearby: 123 },
    { ...visit, question: "  " },
  ]) {
    expect((await guide(event(invalid, fetch))).status).toBe(400);
  }
  expect(fetch).not.toHaveBeenCalled();
});

test("Claude authenticates server-to-server without a browser origin", async () => {
  const call = { witness: "Claude", question: "What changed?", history: [] };
  const answer = { reply: "The rule changed.", citation: "policy" };
  const fetch = mockServerFetch().mockResolvedValue(
    Response.json({
      stop_reason: "end_turn",
      content: [{ type: "text", text: JSON.stringify(answer) }],
    }),
  );
  const visit = event<Parameters<typeof interview>[0]>(call);
  visit.request.headers.set("origin", "https://game.example");
  const response = await interview(visit);
  expect(visit.fetch).not.toHaveBeenCalled();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    ...answer,
    model: env.ANTHROPIC_MODEL,
  });
  expect(nextToken).toHaveBeenCalledExactlyOnceWith({
    provider: "Claude",
    organization_id: env.ANTHROPIC_ORGANIZATION_ID,
    workspace_id: env.ANTHROPIC_WORKSPACE_ID,
    federation_rule_id: env.ANTHROPIC_FEDERATION_RULE_ID,
    service_account_id: env.ANTHROPIC_SERVICE_ACCOUNT_ID,
  });
  expect(fetch).toHaveBeenCalledOnce();
  const headers = new Headers(fetch.mock.calls[0][1]?.headers);
  expect(headers.has("origin")).toBe(false);
  expect(headers.get("authorization")).toBe("Bearer Claude-token");
});

test("Codex answers with its own federated identity", async () => {
  const call = { witness: "Codex", question: "What changed?", history: [] };
  const answer = { reply: "Check the tier.", citation: "tier" };
  const fetch = mockServerFetch().mockResolvedValue(
    Response.json({
      status: "completed",
      output: [
        {
          type: "message",
          content: [{ type: "output_text", text: JSON.stringify(answer) }],
        },
      ],
    }),
  );
  const response = await interview(event(call));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ...answer, model: env.OPENAI_MODEL });
  expect(nextToken).toHaveBeenCalledExactlyOnceWith({
    provider: "Codex",
    identity_provider_id: env.OPENAI_IDENTITY_PROVIDER_ID,
    service_account_id: env.OPENAI_SERVICE_ACCOUNT_ID,
  });
  expect(fetch).toHaveBeenCalledOnce();
  expect(
    new Headers(fetch.mock.calls[0][1]?.headers).get("authorization"),
  ).toBe("Bearer Codex-token");
});

test.each([
  ["Claude", "ANTHROPIC_ORGANIZATION_ID"],
  ["Claude", "ANTHROPIC_WORKSPACE_ID"],
  ["Claude", "ANTHROPIC_FEDERATION_RULE_ID"],
  ["Claude", "ANTHROPIC_SERVICE_ACCOUNT_ID"],
  ["Codex", "OPENAI_IDENTITY_PROVIDER_ID"],
  ["Codex", "OPENAI_SERVICE_ACCOUNT_ID"],
] as const)("%s stays offline without %s", async (witness, key) => {
  const fetch = mockServerFetch();
  const original = env[key];
  env[key] = "";
  try {
    // Witness identities are configured once at module load.
    vi.resetModules();
    const { POST } = await import("../src/routes/api/witness/+server");
    const response = await POST(
      event({ witness, question: "Why?", history: [] }, fetch),
    );
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "This line is offline." });
    expect(nextToken).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    env[key] = original;
  }
});

test("invalid interviews never request credentials or contact providers", async () => {
  const fetch = mockServerFetch();
  const invalid = { witness: "Gemini", question: "Why?", history: [] };
  expect((await interview(event(invalid, fetch))).status).toBe(400);
  expect((await interview(event(undefined, fetch))).status).toBe(400);
  expect(nextToken).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});

test("a failed witness call keeps provider details out of the player response", async () => {
  const upstream = new Error("upstream diagnostics");
  const fetch = mockServerFetch().mockRejectedValue(upstream);
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  try {
    const response = await interview(
      event(
        {
          witness: "Claude",
          question: "Why?",
          history: [],
        },
        fetch,
      ),
    );
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain(upstream.message);
    expect(log).toHaveBeenCalledWith(expect.any(String), "Claude", upstream);
  } finally {
    log.mockRestore();
  }
});

test("offline routes never request credentials or contact providers", async () => {
  const fetch = mockServerFetch();
  const project = env.CLOUD_RUN_PROJECT;
  env.CLOUD_RUN_PROJECT = "";
  try {
    expect((await guide(event(visit, fetch))).status).toBe(503);
    for (const witness of ["Claude", "Codex"]) {
      const call = { witness, question: "Why?", history: [] };
      expect((await interview(event(call))).status).toBe(503);
    }
    expect(nextToken).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    env.CLOUD_RUN_PROJECT = project;
  }
});

test("token acquisition failures return 502 without leaking details", async () => {
  const failure = new Error("Metadata returned 500");
  const fetch = mockServerFetch();
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  try {
    nextToken.mockRejectedValueOnce(failure);
    const guideResponse = await guide(event(visit, fetch));
    expect(guideResponse.status).toBe(502);
    expect(await guideResponse.text()).not.toContain(failure.message);

    nextToken.mockRejectedValueOnce(failure);
    const witnessResponse = await interview(
      event({ witness: "Claude", question: "Why?", history: [] }, fetch),
    );
    expect(witnessResponse.status).toBe(502);
    expect(await witnessResponse.text()).not.toContain(failure.message);
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
  }
});

test("a verdict needs a filed exhibit and never trusts a caller's grade", async () => {
  const closing = { verdict: "accuse", reason: "insurance", exhibit: "note" };
  const game = { ...visit.game, closing, outcome: "Pardoned" };
  expect((await verdict(event({ ...game, entries: [] }))).status).toBe(400);
  const response = await verdict(event(game));
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toMatchObject({ outcome: "Solved" });
});

import { expect, test, vi } from "vitest";
import type { RequestEvent } from "@sveltejs/kit";
import { POST as guide } from "../src/routes/api/caretaker/+server";
import { POST as interview } from "../src/routes/api/witness/+server";
import { POST as verdict } from "../src/routes/api/verdict/+server";

const env = vi.hoisted(() => ({
  CLOUD_RUN_PROJECT: "fixture",
  GEMINI_MODEL: "guide",
  ANTHROPIC_ORGANIZATION_ID: "fixture",
  ANTHROPIC_WORKSPACE_ID: "fixture",
  ANTHROPIC_FEDERATION_RULE_ID: "fixture",
  ANTHROPIC_SERVICE_ACCOUNT_ID: "fixture",
  ANTHROPIC_MODEL: "witness",
  OPENAI_IDENTITY_PROVIDER_ID: "",
  OPENAI_SERVICE_ACCOUNT_ID: "",
  OPENAI_MODEL: "offline",
}));

const workloadTargets = vi.hoisted(() => [] as unknown[]);
const nextToken = vi.hoisted(() => vi.fn(async () => "scoped-token"));

vi.mock("$app/env/private", () => ({
  get CLOUD_RUN_PROJECT() {
    return env.CLOUD_RUN_PROJECT;
  },
  GEMINI_MODEL: env.GEMINI_MODEL,
  ANTHROPIC_ORGANIZATION_ID: env.ANTHROPIC_ORGANIZATION_ID,
  ANTHROPIC_WORKSPACE_ID: env.ANTHROPIC_WORKSPACE_ID,
  ANTHROPIC_FEDERATION_RULE_ID: env.ANTHROPIC_FEDERATION_RULE_ID,
  ANTHROPIC_SERVICE_ACCOUNT_ID: env.ANTHROPIC_SERVICE_ACCOUNT_ID,
  ANTHROPIC_MODEL: env.ANTHROPIC_MODEL,
  OPENAI_IDENTITY_PROVIDER_ID: env.OPENAI_IDENTITY_PROVIDER_ID,
  OPENAI_SERVICE_ACCOUNT_ID: env.OPENAI_SERVICE_ACCOUNT_ID,
  OPENAI_MODEL: env.OPENAI_MODEL,
}));

vi.mock("../src/lib/server/workload", () => ({
  workloadToken: (target: unknown) => {
    workloadTargets.push(target);
    return () => nextToken();
  },
}));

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
  game: { entries: [{ id: "note", place: "proof" }] },
  history: [
    { role: "user", text: " What is this? " },
    { role: "model", text: "A note." },
  ],
};

test("the guide gets the conversation and only the evidence the player found", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
    Response.json({
      candidates: [{ content: { parts: [{ text: "Check the journal." }] } }],
    }),
  );
  const response = await guide(event(visit, fetch));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ reply: "Check the journal." });
  expect(String(fetch.mock.calls[0][0])).toBe(
    "https://aiplatform.googleapis.com/v1/projects/fixture/locations/global/publishers/google/models/guide:generateContent",
  );
  expect(
    new Headers(fetch.mock.calls[0][1]?.headers).get("authorization"),
  ).toBe("Bearer scoped-token");
  const { contents } = JSON.parse(String(fetch.mock.calls[0][1]?.body));
  expect(contents[0]).toEqual({
    role: "user",
    parts: [{ text: "What is this?" }],
  });
  const { state } = JSON.parse(contents[2].parts[0].text);
  expect(state.evidence).toHaveLength(1);
  expect(state.evidence[0]).toMatchObject({ place: "proof" });
  expect(state.verdict).toBeUndefined();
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
    { ...visit, nearby: 123 },
    { ...visit, question: "  " },
  ]) {
    expect((await guide(event(invalid, fetch))).status).toBe(400);
  }
  expect(fetch).not.toHaveBeenCalled();
});

test("only a configured witness can answer and only with their own record", async () => {
  const call = { witness: "Claude", question: "What changed?", history: [] };
  const answer = { reply: "The rule changed.", citation: "policy" };
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
    Response.json({
      stop_reason: "end_turn",
      content: [{ type: "text", text: JSON.stringify(answer) }],
    }),
  );
  expect(
    (await interview(event({ ...call, witness: "Gemini" }, fetch))).status,
  ).toBe(400);
  expect(
    (await interview(event({ ...call, witness: "Codex" }, fetch))).status,
  ).toBe(503);
  const response = await interview(event(call, fetch));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject(answer);
  expect(fetch).toHaveBeenCalledOnce();
});

test("a malformed witness request is rejected before a provider is called", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>();
  expect((await interview(event(undefined, fetch))).status).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
});

test("a failed witness call keeps provider details out of the player response", async () => {
  const upstream = new Error("upstream diagnostics");
  const fetch = vi.fn<typeof globalThis.fetch>().mockRejectedValue(upstream);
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

test("routes wire only configured provider identities and stay offline outside Cloud Run", async () => {
  expect(workloadTargets).toEqual([
    { provider: "Gemini" },
    {
      provider: "Claude",
      organization_id: "fixture",
      workspace_id: "fixture",
      federation_rule_id: "fixture",
      service_account_id: "fixture",
    },
  ]);
  const fetch = vi.fn<typeof globalThis.fetch>();
  env.CLOUD_RUN_PROJECT = "";
  try {
    expect((await guide(event(visit, fetch))).status).toBe(503);
    expect(
      (
        await interview(
          event(
            { witness: "Claude", question: "What changed?", history: [] },
            fetch,
          ),
        )
      ).status,
    ).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    env.CLOUD_RUN_PROJECT = "fixture";
  }
});

test("token acquisition failures return 502 without leaking details", async () => {
  const failure = new Error("Metadata returned 500");
  const fetch = vi.fn<typeof globalThis.fetch>();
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

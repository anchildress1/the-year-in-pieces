import { mock } from "node:test";
import { test, expect } from "@playwright/test";
import { askGemini, interview } from "../src/lib/server/providers";
import {
  readInterview,
  readTestimony,
  witnessPrompt,
} from "../src/lib/server/interview";
import { perMinute } from "../src/lib/server/rateLimit";
import { isPlainObject } from "../src/lib/validation";
import { writtenRecord, type InterviewRequest } from "../src/lib/interviews";

const providers = {
  Claude: { key: "anthropic-fixture", model: "claude-fixture" },
  Codex: { key: "openai-fixture", model: "codex-fixture" },
};
const call: InterviewRequest = {
  witness: "Claude",
  question: "What changed in the rule?",
  history: [],
};

test("only Claude receives the Anthropic message and its two records", async () => {
  const answer = { reply: "The floor stayed.", citation: "policy" };
  const mock: typeof fetch = async (url, init) => {
    expect(url).toBe("https://api.anthropic.com/v1/messages");
    const headers = new Headers(init?.headers);
    expect(headers.get("x-api-key")).toBe(providers.Claude.key);
    expect(headers.has("authorization")).toBe(false);
    const body = JSON.parse(String(init?.body));
    expect(body.model).toBe(providers.Claude.model);
    expect(body.output_config.format.schema.properties.citation.enum).toEqual([
      "prompts",
      "policy",
    ]);
    expect(JSON.parse(body.messages[0].content)).toEqual({
      question: call.question,
      history: [],
    });
    return Response.json({
      stop_reason: "end_turn",
      content: [{ type: "text", text: JSON.stringify(answer) }],
    });
  };
  expect(await interview(mock, providers.Claude, call)).toEqual({
    ...answer,
    model: providers.Claude.model,
  });
});

test("Codex sees the selected challenge and only its own history", async () => {
  const answer = { reply: "Check the tier.", citation: "tier" };
  const challenge = { citation: "policy", reply: "The floor stayed." } as const;
  const mock: typeof fetch = async (url, init) => {
    expect(url).toBe("https://api.openai.com/v1/responses");
    const headers = new Headers(init?.headers);
    expect(headers.get("authorization")).toBe("Bearer " + providers.Codex.key);
    expect(headers.has("x-api-key")).toBe(false);
    const body = JSON.parse(String(init?.body));
    expect(body.store).toBe(false);
    expect(body.model).toBe(providers.Codex.model);
    expect(body.text.format.schema.properties.citation.enum).toEqual([
      "sample",
      "tier",
    ]);
    expect(JSON.parse(body.input)).toMatchObject({
      history: [],
      challenge: { statement: challenge.reply },
    });
    return Response.json({
      status: "completed",
      output: [
        { type: "reasoning" },
        {
          type: "message",
          content: [{ type: "output_text", text: JSON.stringify(answer) }],
        },
      ],
    });
  };
  expect(
    await interview(mock, providers.Codex, {
      ...call,
      witness: "Codex",
      challenge,
    }),
  ).toEqual({ ...answer, model: providers.Codex.model });
});

test("Gemini uses the guide key and hides thought parts", async () => {
  const mock: typeof fetch = async (url, init) => {
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/guide:generateContent",
    );
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe(
      "guide-fixture",
    );
    return Response.json({
      candidates: [
        {
          content: {
            parts: [
              { thought: true, text: "private" },
              { text: "Try the Gallery." },
            ],
          },
        },
      ],
    });
  };
  expect(
    await askGemini(
      mock,
      { key: "guide-fixture", model: "guide" },
      "guide",
      [],
    ),
  ).toBe("Try the Gallery.");
});

test("a failing line reports its status and never borrows a provider", async () => {
  const calls: string[] = [];
  const mock: typeof fetch = async (url) => {
    calls.push(String(url));
    return new Response(null, { status: 429 });
  };
  await expect(interview(mock, providers.Claude, call)).rejects.toThrow(
    "Provider returned 429",
  );
  expect(calls).toEqual(["https://api.anthropic.com/v1/messages"]);
  expect(writtenRecord(call)).toBe("policy");
  expect(writtenRecord({ ...call, witness: "Codex", exhibit: "copy" })).toBe(
    "tier",
  );
});

test("only a known record can enter the game", () => {
  expect(() =>
    readTestimony("Claude", '{"citation":"tier","reply":"test"}'),
  ).toThrow();
  expect(() =>
    readTestimony("Codex", '{"citation":"sample","reply":""}'),
  ).toThrow();
  expect(readInterview(null)).toBeUndefined();
  for (const changes of [
    { witness: "Gemini" },
    { question: "" },
    { question: "x".repeat(301) },
    { exhibit: "forged" },
    { history: [null] },
    { history: Array(4).fill({ question: "test", reply: "test" }) },
    { challenge: { citation: "prompts", reply: "same line" } },
    { challenge: { citation: "tier", reply: "test" }, exhibit: "copy" },
  ])
    expect(readInterview({ ...call, ...changes })).toBeUndefined();
  const history = [{ question: "Before?", reply: "Check the wording." }];
  const valid = readInterview({
    ...call,
    exhibit: "copy",
    history,
    closing: "spoilers",
  });
  expect(valid).toEqual({ ...call, exhibit: "copy", history });
  expect(witnessPrompt({ ...call, exhibit: "copy" }).input).toContain(
    "The corrected test",
  );
  const challenge = { citation: "sample", reply: "Compare samples." };
  expect(readInterview({ ...call, challenge })).toEqual({ ...call, challenge });
});

test("malformed provider responses and non-STOP Gemini replies fail loudly", async () => {
  const malformedClaude: typeof fetch = async () =>
    Response.json({ stop_reason: "end_turn", content: "not-an-array" });
  await expect(
    interview(malformedClaude, providers.Claude, call),
  ).rejects.toThrow("Malformed Claude response");

  const malformedCodex: typeof fetch = async () =>
    Response.json({ status: "completed", output: null });
  await expect(
    interview(malformedCodex, providers.Codex, { ...call, witness: "Codex" }),
  ).rejects.toThrow("Malformed Codex response");

  const truncatedGemini: typeof fetch = async () =>
    Response.json({
      candidates: [
        {
          finishReason: "MAX_TOKENS",
          content: { parts: [{ text: "Cut off" }] },
        },
      ],
    });
  await expect(
    askGemini(
      truncatedGemini,
      { key: "guide-fixture", model: "guide" },
      "guide",
      [],
    ),
  ).rejects.toThrow("Incomplete Caretaker reply");

  const nonJson: typeof fetch = async () =>
    new Response("<html>502</html>", { status: 200 });
  await expect(interview(nonJson, providers.Claude, call)).rejects.toThrow(
    "Invalid provider response",
  );

  expect(() => readTestimony("Claude", "not-json")).toThrow(
    "Invalid witness record",
  );
  expect(readInterview({ ...call, question: "  Trim me  " })?.question).toBe(
    "Trim me",
  );
  expect(isPlainObject([])).toBe(false);
  expect(isPlainObject({ ok: true })).toBe(true);
});

test("unconfigured witness endpoints return offline and reject invalid interviews", async ({
  request,
}) => {
  for (const witness of ["Claude", "Codex"]) {
    const response = await request.post("/api/witness", {
      data: { ...call, witness },
    });
    expect(response.status()).toBe(503);
  }
  const invalid = await request.post("/api/witness", {
    data: { ...call, witness: "Gemini" },
  });
  expect(invalid.status()).toBe(400);
});

test("offline lines never spend the live budget", async ({ request }) => {
  for (let ask = 0; ask < 51; ask++) {
    const response = await request.post("/api/witness", { data: call });
    expect(response.status()).toBe(503);
  }
});

test("a provider budget is independent and resets after a minute", () => {
  const start = Date.now();
  let now = start;
  const clock = mock.method(Date, "now", () => now);
  try {
    const budget = perMinute(2);
    expect(budget()).toBe(0);
    expect(budget()).toBe(0);
    expect(budget()).toBe(60);
    expect(perMinute(2)()).toBe(0);
    now = start + 59_999;
    expect(budget()).toBe(1);
    now = start + 60_000;
    expect(budget()).toBe(0);
  } finally {
    clock.mock.restore();
  }
});

test("the production server grades verdicts and blocks cross-site forms", async ({
  request,
  baseURL,
}) => {
  const data = JSON.stringify({
    entries: [{ id: "copy", place: "proof" }],
    closing: { verdict: "accuse", reason: "insurance", exhibit: "copy" },
  });
  const valid = await request.post("/api/verdict", {
    data,
    headers: { origin: baseURL!, "content-type": "application/json" },
  });
  expect(valid.status()).toBe(200);
  expect(await valid.json()).toMatchObject({ outcome: "Solved" });
  const crossSite = await request.post("/api/verdict", {
    data,
    headers: { origin: "https://example.com", "content-type": "text/plain" },
  });
  expect(crossSite.status()).toBe(403);
});

for (const witness of ["Claude", "Codex"] as const) {
  test(witness + " rejects malformed content with a type error", async () => {
    const mock: typeof fetch = async () =>
      Response.json(
        witness === "Claude"
          ? { stop_reason: "end_turn", content: null }
          : { status: "completed", output: null },
      );
    await expect(
      interview(mock, providers[witness], { ...call, witness }),
    ).rejects.toThrow(TypeError);
  });
}

test("Gemini rejects malformed candidates with a type error", async () => {
  const mock: typeof fetch = async () => Response.json({ candidates: null });
  await expect(
    askGemini(mock, { key: "guide-fixture", model: "guide" }, "guide", []),
  ).rejects.toThrow(TypeError);
});

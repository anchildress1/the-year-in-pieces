import { test, expect } from "@playwright/test";
import { askGemini, interview } from "../src/lib/server/providers";
import {
  readInterview,
  readTestimony,
  witnessPrompt,
} from "../src/lib/server/interview";
import { perMinute } from "../src/lib/server/rateLimit";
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
  expect(await interview(mock, providers, call)).toEqual({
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
    await interview(mock, providers, { ...call, witness: "Codex", challenge }),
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

test("a disconnected line never borrows a provider", async () => {
  const calls: string[] = [];
  const mock: typeof fetch = async (url) => {
    calls.push(String(url));
    return new Response(null, { status: 429 });
  };
  expect(
    await interview(
      mock,
      { ...providers, Claude: { key: "", model: "unused" } },
      call,
    ),
  ).toBeUndefined();
  await expect(interview(mock, providers, call)).rejects.toThrow(
    "Provider unavailable",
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

test("provider budgets are independent", () => {
  const first = perMinute(1);
  const second = perMinute(1);
  expect(first()).toBe(0);
  expect(first()).toBeGreaterThan(0);
  expect(second()).toBe(0);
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
  const external = await request.post("/api/witness", {
    headers: { origin: "https://example.com" },
    data: call,
  });
  expect(external.status()).toBe(403);
});

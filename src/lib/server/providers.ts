import { isPlainObject } from "../validation";
import { readTestimony, witnessPrompt } from "./interview";
import type { InterviewRequest } from "../interviews";

export type Provider = { token: string; model: string };
type Prompt = ReturnType<typeof witnessPrompt>;

async function post(
  fetcher: typeof fetch,
  url: string,
  headers: Record<string, string>,
  body: object,
) {
  const response = await fetcher(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
    redirect: "error",
  });
  if (!response.ok) throw new Error("Provider returned " + response.status);
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new Error("Invalid provider response");
  }
}

async function askClaude(
  fetcher: typeof fetch,
  { token, model }: Provider,
  { instructions, input, schema }: Prompt,
) {
  const response = await post(
    fetcher,
    "https://api.anthropic.com/v1/messages",
    { Authorization: "Bearer " + token, "anthropic-version": "2023-06-01" },
    {
      model,
      system: instructions,
      messages: [{ role: "user", content: input }],
      max_tokens: 768,
      output_config: { format: { type: "json_schema", schema } },
    },
  );
  if (!isPlainObject(response) || response.stop_reason !== "end_turn") {
    throw new Error("Incomplete Claude response");
  }
  if (!Array.isArray(response.content)) {
    throw new TypeError("Malformed Claude response");
  }
  const textBlock = response.content.find(
    (block): block is { type: "text"; text: string } =>
      isPlainObject(block) &&
      block.type === "text" &&
      typeof block.text === "string",
  );
  return textBlock?.text;
}

async function askCodex(
  fetcher: typeof fetch,
  { token, model }: Provider,
  { instructions, input, schema }: Prompt,
) {
  const response = await post(
    fetcher,
    "https://api.openai.com/v1/responses",
    { Authorization: "Bearer " + token },
    {
      model,
      instructions,
      input,
      store: false,
      max_output_tokens: 1024,
      reasoning: { effort: "low" },
      text: {
        format: {
          type: "json_schema",
          name: "testimony",
          strict: true,
          schema,
        },
      },
    },
  );
  if (!isPlainObject(response) || response.status !== "completed") {
    throw new Error("Incomplete Codex response");
  }
  if (!Array.isArray(response.output)) {
    throw new TypeError("Malformed Codex response");
  }
  const message = response.output.find(
    (item): item is { content: unknown[] } =>
      isPlainObject(item) &&
      item.type === "message" &&
      Array.isArray(item.content),
  );
  const textBlock = message?.content.find(
    (block): block is { type: "output_text"; text: string } =>
      isPlainObject(block) &&
      block.type === "output_text" &&
      typeof block.text === "string",
  );
  return textBlock?.text;
}

export async function interview(
  fetcher: typeof fetch,
  provider: Provider,
  request: InterviewRequest,
) {
  const ask = request.witness === "Claude" ? askClaude : askCodex;
  const text = await ask(fetcher, provider, witnessPrompt(request));
  if (!text) throw new Error("Empty witness reply");
  return { ...readTestimony(request.witness, text), model: provider.model };
}

export async function askGemini(
  fetcher: typeof fetch,
  { token, model, project }: Provider & { project: string },
  instructions: string,
  contents: object[],
) {
  const response = await post(
    fetcher,
    `https://aiplatform.googleapis.com/v1/projects/${encodeURIComponent(project)}/locations/global/publishers/google/models/${encodeURIComponent(model)}:generateContent`,
    { Authorization: "Bearer " + token },
    {
      systemInstruction: { parts: [{ text: instructions }] },
      contents,
      generationConfig: {
        maxOutputTokens: 2048,
        thinkingConfig: { thinkingLevel: "LOW" },
      },
    },
  );
  if (!isPlainObject(response) || !Array.isArray(response.candidates)) {
    throw new TypeError("Malformed Caretaker response");
  }
  const candidate = response.candidates[0];
  if (!isPlainObject(candidate)) {
    throw new Error("Empty Caretaker reply");
  }
  if (
    candidate.finishReason !== undefined &&
    candidate.finishReason !== "STOP"
  ) {
    throw new Error("Incomplete Caretaker reply");
  }
  const content = candidate.content;
  const parts =
    isPlainObject(content) && Array.isArray(content.parts) ? content.parts : [];
  const reply = parts
    .filter(
      (part): part is { text: string; thought?: boolean } =>
        isPlainObject(part) && !part.thought && typeof part.text === "string",
    )
    .map((part) => part.text)
    .join("\n")
    .trim();
  if (!reply) throw new Error("Empty Caretaker reply");
  return reply.slice(0, 1200);
}

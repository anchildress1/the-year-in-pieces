import { readTestimony, witnessPrompt } from "./interview";
import type { InterviewRequest } from "../interviews";

export type Provider = { key: string; model: string };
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
  if (!response.ok) throw new Error("Provider unavailable");
  return response.json();
}

async function askClaude(
  fetcher: typeof fetch,
  { key, model }: Provider,
  { instructions, input, schema }: Prompt,
) {
  const response: {
    content: { type: string; text?: string }[];
    stop_reason: string;
  } = await post(
    fetcher,
    "https://api.anthropic.com/v1/messages",
    { "x-api-key": key, "anthropic-version": "2023-06-01" },
    {
      model,
      system: instructions,
      messages: [{ role: "user", content: input }],
      max_tokens: 768,
      output_config: { format: { type: "json_schema", schema } },
    },
  );
  if (response.stop_reason !== "end_turn")
    throw new Error("Incomplete Claude response");
  return response.content.find((block) => block.type === "text")?.text;
}

async function askCodex(
  fetcher: typeof fetch,
  { key, model }: Provider,
  { instructions, input, schema }: Prompt,
) {
  type Item = { type: string; content?: { type: string; text?: string }[] };
  const response: { output: Item[]; status: string } = await post(
    fetcher,
    "https://api.openai.com/v1/responses",
    { Authorization: "Bearer " + key },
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
  if (response.status !== "completed")
    throw new Error("Incomplete Codex response");
  return response.output
    .find((item) => item.type === "message")
    ?.content?.find((block) => block.type === "output_text")?.text;
}

export async function interview(
  fetcher: typeof fetch,
  providers: Record<InterviewRequest["witness"], Provider>,
  request: InterviewRequest,
) {
  const provider = providers[request.witness];
  if (!provider.key) return;
  const ask = request.witness === "Claude" ? askClaude : askCodex;
  const text = await ask(fetcher, provider, witnessPrompt(request));
  if (!text) throw new Error("Empty witness reply");
  return { ...readTestimony(request.witness, text), model: provider.model };
}

export async function askGemini(
  fetcher: typeof fetch,
  { key, model }: Provider,
  instructions: string,
  contents: object[],
) {
  type Part = { text?: string; thought?: boolean };
  const response: { candidates?: { content?: { parts?: Part[] } }[] } =
    await post(
      fetcher,
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      { "x-goog-api-key": key },
      {
        systemInstruction: { parts: [{ text: instructions }] },
        contents,
        generationConfig: {
          maxOutputTokens: 768,
          thinkingConfig: { thinkingLevel: "LOW" },
        },
      },
    );
  const reply = response.candidates?.[0]?.content?.parts
    ?.filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => part.text)
    .join("\n")
    .trim();
  if (!reply) throw new Error("Empty Caretaker reply");
  return reply.slice(0, 1200);
}

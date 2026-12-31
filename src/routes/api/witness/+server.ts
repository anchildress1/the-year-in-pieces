import { json } from "@sveltejs/kit";
import {
  ANTHROPIC_API_KEY,
  ANTHROPIC_MODEL,
  OPENAI_API_KEY,
  OPENAI_MODEL,
} from "$app/env/private";
import { readInterview } from "../../../lib/server/interview";
import { interview } from "../../../lib/server/providers";
import { perMinute } from "../../../lib/server/rateLimit";
import type { RequestHandler } from "./$types";

const providers = {
  Claude: { key: ANTHROPIC_API_KEY ?? "", model: ANTHROPIC_MODEL },
  Codex: { key: OPENAI_API_KEY ?? "", model: OPENAI_MODEL },
};
const retryAfter = { Claude: perMinute(15), Codex: perMinute(15) };

export const POST: RequestHandler = async ({ request, url, fetch }) => {
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin)
    return json({ error: "Use the Parlor telephone." }, { status: 403 });
  const raw = await request.text();
  if (raw.length > 12_000)
    return json({ error: "Conversation too long." }, { status: 413 });
  let call;
  try {
    call = readInterview(JSON.parse(raw));
  } catch {
    return json({ error: "Invalid request." }, { status: 400 });
  }
  if (!call) return json({ error: "Invalid interview." }, { status: 400 });
  const wait = retryAfter[call.witness]();
  if (wait)
    return json(
      { error: "Line busy." },
      { status: 429, headers: { "Retry-After": String(wait) } },
    );
  try {
    const answer = await interview(fetch, providers, call);
    if (!answer)
      return json({ error: "This line is offline." }, { status: 503 });
    return json(answer, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return json({ error: "The line was interrupted." }, { status: 502 });
  }
};

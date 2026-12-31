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
const retryAfter = { Claude: perMinute(50), Codex: perMinute(50) };

export const POST: RequestHandler = async ({ request, fetch }) => {
  let call;
  try {
    call = readInterview(await request.json());
  } catch {
    return json({ error: "Invalid request." }, { status: 400 });
  }
  if (!call) return json({ error: "Invalid interview." }, { status: 400 });
  const provider = providers[call.witness];
  if (!provider.key) {
    return json({ error: "This line is offline." }, { status: 503 });
  }
  const wait = retryAfter[call.witness]();
  if (wait) {
    return json(
      { error: "Line busy." },
      { status: 429, headers: { "Retry-After": String(wait) } },
    );
  }
  try {
    const answer = await interview(fetch, provider, call);
    return json(answer, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Witness request failed", call.witness, error);
    return json({ error: "The line was interrupted." }, { status: 502 });
  }
};

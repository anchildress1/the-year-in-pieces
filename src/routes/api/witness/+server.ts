import { json } from "@sveltejs/kit";
import {
  CLOUD_RUN_PROJECT,
  ANTHROPIC_ORGANIZATION_ID,
  ANTHROPIC_WORKSPACE_ID,
  ANTHROPIC_FEDERATION_RULE_ID,
  ANTHROPIC_SERVICE_ACCOUNT_ID,
  ANTHROPIC_MODEL,
  OPENAI_IDENTITY_PROVIDER_ID,
  OPENAI_SERVICE_ACCOUNT_ID,
  OPENAI_MODEL,
} from "$app/env/private";
import { readInterview } from "../../../lib/server/interview";
import { workloadToken } from "../../../lib/server/workload";
import { interview } from "../../../lib/server/providers";
import { perMinute } from "../../../lib/server/rateLimit";
import type { RequestHandler } from "./$types";

const providers = {
  Claude: {
    model: ANTHROPIC_MODEL,
    token:
      ANTHROPIC_ORGANIZATION_ID &&
      ANTHROPIC_WORKSPACE_ID &&
      ANTHROPIC_FEDERATION_RULE_ID &&
      ANTHROPIC_SERVICE_ACCOUNT_ID &&
      workloadToken({
        provider: "Claude",
        organization_id: ANTHROPIC_ORGANIZATION_ID,
        workspace_id: ANTHROPIC_WORKSPACE_ID,
        federation_rule_id: ANTHROPIC_FEDERATION_RULE_ID,
        service_account_id: ANTHROPIC_SERVICE_ACCOUNT_ID,
      }),
  },
  Codex: {
    model: OPENAI_MODEL,
    token:
      OPENAI_IDENTITY_PROVIDER_ID &&
      OPENAI_SERVICE_ACCOUNT_ID &&
      workloadToken({
        provider: "Codex",
        identity_provider_id: OPENAI_IDENTITY_PROVIDER_ID,
        service_account_id: OPENAI_SERVICE_ACCOUNT_ID,
      }),
  },
};
const retryAfter = { Claude: perMinute(50), Codex: perMinute(50) };

export const POST: RequestHandler = async ({ request }) => {
  let call;
  try {
    call = readInterview(await request.json());
  } catch {
    return json({ error: "Invalid request." }, { status: 400 });
  }
  if (!call) return json({ error: "Invalid interview." }, { status: 400 });
  const provider = providers[call.witness];
  // CLOUD_RUN_PROJECT gates live calls so local runs with .env.local mapping IDs stay offline.
  if (!CLOUD_RUN_PROJECT || !provider.token) {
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
    const answer = await interview(
      // SvelteKit adds Origin to outgoing POSTs, which Anthropic treats as browser calls.
      globalThis.fetch,
      { model: provider.model, token: await provider.token() },
      call,
    );
    return json(answer, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Witness request failed", call.witness, error);
    return json({ error: "The line was interrupted." }, { status: 502 });
  }
};

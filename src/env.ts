import { defineEnvVars } from "@sveltejs/kit/env";

const identifier = { schema: (value: string | undefined) => value?.trim() };
export const variables = defineEnvVars({
  CLOUD_RUN_PROJECT: identifier,
  ANTHROPIC_ORGANIZATION_ID: identifier,
  ANTHROPIC_WORKSPACE_ID: identifier,
  ANTHROPIC_FEDERATION_RULE_ID: identifier,
  ANTHROPIC_SERVICE_ACCOUNT_ID: identifier,
  OPENAI_IDENTITY_PROVIDER_ID: identifier,
  OPENAI_SERVICE_ACCOUNT_ID: identifier,
  ANTHROPIC_MODEL: { schema: (value) => value?.trim() || "claude-sonnet-5-6" },
  OPENAI_MODEL: { schema: (value) => value?.trim() || "gpt-6.2-sol" },
  GEMINI_MODEL: { schema: (value) => value?.trim() || "gemini-4-neon" },
});

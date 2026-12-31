import { defineEnvVars } from "@sveltejs/kit/env";

export const variables = defineEnvVars({
  ANTHROPIC_API_KEY: { schema: (value) => value?.trim() },
  ANTHROPIC_MODEL: { schema: (value) => value?.trim() || "claude-haiku-5-5" },
  OPENAI_API_KEY: { schema: (value) => value?.trim() },
  OPENAI_MODEL: { schema: (value) => value?.trim() || "gpt-6.2-sol" },
  GEMINI_API_KEY: { schema: (value) => value?.trim() },
  GEMINI_MODEL: { schema: (value) => value?.trim() || "gemini-3.8-flash" },
});

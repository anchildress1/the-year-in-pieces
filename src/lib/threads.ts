import { finds } from "./archive";

const pairs = [
  ["project-save-the-sun", "dev-3877305"],
  ["project-happen-to-have", "dev-4592956"],
  ["project-commit-chronicles", "dev-4127445"],
  ["project-vestige", "vestige"],
  ["carbon", "dev-3423911"],
  ["project-wild-find", "dev-4830367"],
  ["project-legacy-smelter", "dev-3491667"],
  ["project-soundboard", "dev-4797619"],
  ["project-unearthed", "dev-3524597"],
  ["project-gravespeaker", "dev-4956279"],
  ["project-rai-attribution-bench", "dev-4758661"],
  ["project-rai-lint", "dev-3179594"],
  ["project-dev-community-dashboard", "dev-3298442"],
  ["project-system-notes", "dev-3242039"],
  ["project-supascribe-notes-mcp", "dev-3345804"],
];

export function sources(id: string) {
  const ids = pairs.find((pair) => pair.includes(id)) ?? [id];
  return finds.filter((find) => ids.includes(find.id));
}

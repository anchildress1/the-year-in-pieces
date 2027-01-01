Treat this file as the canonical instruction source for `the-year-in-pieces`. If a local instruction file conflicts, prefer this file.

## Non-Negotiable Constraints

- Ship long-term maintainable fixes only; never land quick fixes.
- Remove local scratch or ad-hoc validation files before committing.
- Never weaken TypeScript `strict: true` or add `// @ts-ignore` without a justifying comment.
- Keep workload tokens in server memory. Never store provider credentials in the browser, logs or game state.
- Do not add new documentation files unless explicitly asked.

## Stack

- SvelteKit 3 + Svelte 5 + Three.js (`@threlte/core`, `@threlte/extras`) + `@sveltejs/adapter-node`
- Node `>= 24`, ESM only, `pnpm` (`pnpm-lock.yaml`)
- Tests: Vitest for TypeScript logic (`tests/**/*.test.ts`, 85% coverage gate, constants excluded); Playwright against the production Node build (`tests/**/*.spec.ts`)

## Validation

Run before committing or returning code:

| Check          | Command             |
| -------------- | ------------------- |
| Format         | `make format-check` |
| Types & Svelte | `make typecheck`    |
| Workflows      | `make actionlint`   |
| Secrets        | `make secret-scan`  |
| Build + Tests  | `make test`         |
| Full gate      | `make ai-checks`    |

## GitHub Actions

- Pin every action (`actions/*` included) to a full commit SHA with a `# vX.Y.Z` comment.
- Keep secrets step-scoped; never place secrets in job-level or workflow-level `env`.
- Run `pnpm install --frozen-lockfile --ignore-scripts` in CI jobs.
- Validate workflow edits with `actionlint` before committing.

## Commits

- Use Conventional Commits v1.0.0 (`commitlint.config.js`).
- GPG-sign commits (`git commit -S`).
- Include exactly one RAI attribution footer (`Generated-by`, `Co-authored-by`, `Assisted-by`, or `Commit-generated-by`).

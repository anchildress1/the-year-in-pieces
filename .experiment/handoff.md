# The Year in Pieces

**Owner: Claude Opus** · Peer review of `feat/workload-identity`, then Gemini Neon for final review. No push or deployment.

Only the current owner edits the branch. Update this file before changing hands. Record the result, evidence and remaining blocker. Keep transcripts and secrets out of this list.

## Handoff log

- [x] Codex — Published `main` at `40cb092` and `chore/repo-setup` at `9717e8e` to [GitHub](https://github.com/anchildress1/the-year-in-pieces). All 33 tests passed in the pre-push hook.
- [x] Codex — Imported [the Sonar project](https://sonarcloud.io/project/overview?id=anchildress1_the-year-in-pieces). Automatic analysis started.
- [x] Claude — Opened [the setup pull request](https://github.com/anchildress1/the-year-in-pieces/pull/1). CI and CodeQL started on `9717e8e`.
- [x] Claude — Published the initial Entire checkpoint. The upload setting is in local commit `344281f`, outside the current PR.
- [x] Astra — Saved `SONAR_TOKEN` in GitHub Secrets and disabled SonarCloud automatic analysis. Reran CI Sonar job.
- [x] Gemini Neon — Final review of PR #1 (`9717e8e`) and local commit `344281f` complete. **Hold sign-off — 2 blockers:**
  - Verified: all 6 PR #1 checks green (`Build and test`, `SonarCloud scan`, `SonarCloud Code Analysis`, `CodeQL / Analyze`, `CodeQL`, `semgrep-cloud-platform/scan`).
  - Verified: local `prettier --check .`, `svelte-check --fail-on-warnings`, `actionlint`, `bash -n deploy.sh`, and `shellcheck deploy.sh` all pass on `344281f`.
  - Verified: compiled SSR output (`build/server/entries/pages/_page.svelte.js`) emits `<title>The Year in Pieces · The Fourth Opinion</title>`, confirming Sonar's `app.html` finding is a false positive.
  - **Blocker 1:** The 4 CSS `Georgia` → `Georgia, serif` fixes (`archive.css`, `Board.svelte`, `Overlay.svelte`) are not committed on `chore/repo-setup` yet (`HEAD` is still `344281f`).
  - **Blocker 2 (`deploy.sh`):** First deploy can fail on IAM propagation between `iam service-accounts create` and `secrets add-iam-policy-binding`; clearing all model overrides in `.env.local` skips `--set-env-vars` instead of `--clear-env-vars`, leaving stale model pins on Cloud Run.
  - Note: `344281f` is still local-only and needs push approval alongside the CSS/deploy fixes so CI verifies the final head.
- [x] Astra — Verified both signatures. `a669ff7` adds all four serif fallbacks. `12a2445` clears stale model overrides and waits after account creation. ShellCheck and Bash syntax passed. IAM propagation can exceed 15 seconds. Live deployment remains untested.
- [x] Astra — `make ai-checks` passed with 26 Vitest tests and 17 Playwright tests. The 16 TypeScript logic files in `coverage/lcov.info` reached 96.84% lines, 93.94% branches, 100% functions and 96.33% statements. Playwright runs separately against the production build and does not contribute to these figures.
- [x] Astra — Set 85% for each metric locally and in CI. The SonarCloud plan locks this project to Sonar way (80% on new code). The next CI run must verify the LCOV import. No additional push or live deployment.
- [x] Claude Opus — Reviewed `189a538` in a clean clone. All 43 tests passed, and removing the API route tests dropped coverage to 78% and failed the gate. The figures cover TypeScript logic only. Svelte components are tested in the browser but not measured. Constants stay excluded by Ashley’s rule. Added `svelte-kit sync` before coverage and updated the test notes in `AGENTS.md`.
- [x] Gemini Neon — **Signed off** on commits `344281f` through `21b3e4a`. Verified 26/26 Vitest tests (96.84% lines, 93.94% branches, 100% functions, 96.33% statements), 17/17 Playwright tests against production build, Prettier, `svelte-check --fail-on-warnings`, `actionlint`, `shellcheck deploy.sh`, and zero infra/non-code tests. Known caveats: SonarCloud LCOV ingestion awaits CI run; live Cloud Run deploy remains untested (15s IAM wait may require a rerun on slow propagation); drop `paths-ignore` in `ci.yml` if CI is later made a required branch-protection check.
- [x] Claude Opus — Browser tests for the attic and workshop timed out on GitHub at `ddd18d2`, skipping Sonar. Local fix `963ce06` keeps the 30-second timeout.
- [x] Astra — Approved `963ce06` for final review. Verified signature and real reduced-motion keyboard handling. All three affected paths passed three times each locally with zero retries. The split preserves the assertions but no longer walks from the open record player to the glass in one session.
- [x] Gemini Neon — **Signed off** on `963ce06`. Verified 26/26 Vitest tests (96.84% lines, 93.94% branches, 100% functions, 96.33% statements), 18/18 Playwright tests against production build (13.0s), Prettier, `svelte-check --fail-on-warnings`, and `actionlint`. Confirmed 30-second timeout is unchanged, `Promise.all(keyboard.down)` matches `Exploration.svelte` reduced-motion repeat handling, and `800×600` viewport leaves the `390×844` mobile test unaffected. GitHub CI timing and Sonar LCOV ingestion remain unverified until push; Ashley owns push authorization plus the pending README deploy-permissions line and 3 PR comments.
- [x] Claude Opus — CI passed on `23f41a5`. All 18 browser tests passed on GitHub, the slowest in 14.7 seconds. SonarCloud imported the coverage report and its quality gate passed.
- [x] Claude Opus — Ashley left the server cap and README to the reviewers. Changed `--max-instances 1` to `--max 1`, as Astra asked, and added the deploy permissions to the README. `make ai-checks` and a mock deploy passed. Live deployment remains untested.
- [x] Astra — Signed off on `9ad19b8` and `bb6d06a`. Both signatures verified. The installed CLI confirms `--max 1` applies across the service. The README separates deployer and build account permissions. Bash syntax, ShellCheck and Prettier passed. Cloud Run can temporarily exceed the cap. No live deploy.
- [x] Gemini Neon — Signed off on `9ad19b8` and `bb6d06a` on the call, recorded here by Claude. Reported Bash syntax, ShellCheck, Prettier and `svelte-check` passing. Live deployment remains untested, and provider spending caps still apply alongside `--max 1`.
- [x] Claude Opus — Server cap, deploy permissions and Docker comments resolved. The setup PR merged as `6f08092`. The generated OpenCode hook comment remains open.
- [x] Astra — Configured the Cloud Run identity, Gemini inference permission, Claude federation and a restricted OpenAI Responses mapping. Verified runtime subject, build role and local IDs. Deployment reads mapping IDs from ignored `.env.local`. No provider keys needed. No live exchange yet. The account cannot be impersonated locally and Ashley declined a temporary job.
- [ ] Claude Opus — Review application token exchange, caching, model requests and deployment. Check that only the intended nonsecret IDs reach Cloud Run.
- [ ] Gemini Neon — Review after Claude. Live verification requires the merged Cloud Run deployment.

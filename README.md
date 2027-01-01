# The Year in Pieces

**The Fourth Opinion** is a first-person investigation into a September decision in Ashley Childress’s 2026 project _Happen to Have?_ Follow the evidence through nine rooms, then decide whether Ashley kept four AI reviews after one matched their accuracy.

---

## Table of Contents

- [About](#about)
- [Features](#features)
- [How to Play](#how-to-play)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Deploy](#deploy)
- [Security](#security)
- [License](#license)
- [Acknowledgements](#acknowledgements)
- [Author](#author)

---

## About

Explore a manor built from Ashley’s 2026 projects and DEV posts. Collect clues, question two AI witnesses and defend a verdict. The game grades your reasoning, then shows what really happened.

The decisions come from project records. The rooms, props, witness dialogue and closing jokes are dramatizations.

---

## Features

| Feature             | What you get                                                        |
| ------------------- | ------------------------------------------------------------------- |
| Nine rooms          | A 3D manor to walk, with room exits as buttons if 3D fails          |
| Investigation board | File clues as proof or objection, and compare any two               |
| AI witnesses        | Claude and Codex answer questions and challenge each other          |
| The Caretaker       | A guide with room hints, optional speech and live Gemini replies    |
| Case file           | A graded verdict to share, without your chat or Spotify link        |
| The workshop        | Carbon Trace, Vestige, stained glass and an optional Spotify player |

---

## How to Play

- Walk with WASD, turn with the arrow keys or drag, and press E near a door or exhibit. Touch controls work too. Reduced motion uses individual steps.
- Start at the Gallery masks. Inspect the note and journal independently. Check the accompanying archive for the project and its DEV post.
- Pocket a clue to decide later. File **Proof** for keeping four or **Objection** for merging. Filing is permanent.
- Press B anywhere to open the board. Select two notes to compare them. Close with B, E or Escape to resume in place, or return directly to the Entry Hall.
- Question Claude and Codex on the Parlor telephone. Use **Challenge** to put one witness’s last statement to the other. You can file the cited record, even when the live line is down.
- After one filing, deliver a verdict at the Entry Hall board. Cite an exhibit and select your reason. Both verdicts open the attic.

---

## Tech Stack

- **Language:** TypeScript 7
- **Framework:** Svelte 5 and SvelteKit 3
- **3D:** Three.js with Threlte
- **Runtime:** Node.js 24 or newer
- **Tooling:** Vite, Vitest, Playwright, Prettier and svelte-check

---

## Architecture

```mermaid
flowchart LR
    accTitle: The Year in Pieces architecture
    accDescr: The browser game saves locally and calls three server routes. The verdict route grades alone. The witness and caretaker routes call AI providers through the Cloud Run service identity, and the browser falls back to written testimony or room hints when they cannot.
    Player([Player]) --> Game[Browser game]
    Game --> Save[(Local storage)]
    Game --> Verdict[Verdict route]
    Game --> Witness[Witness route]
    Game --> Caretaker[Caretaker route]
    Witness -.-> Claude[Anthropic]
    Witness -.-> Codex[OpenAI]
    Caretaker -.-> Gemini[Google Gemini]
```

Dotted lines are optional. Outside Cloud Run, witnesses give written testimony and the Caretaker gives room hints. The verdict route never calls an AI provider. Saves stay in the browser, and there is no database.

---

## Project Structure

```text
src/
├── env.ts            # Workload identifiers and default models
├── lib/              # Rooms, clues, game rules and components
│   └── server/       # AI providers, rate limits and verdict grading
└── routes/
    ├── +page.svelte  # The game
    └── api/          # Caretaker, witness and verdict routes
static/               # Textures and artwork
tests/                # Rules, provider and browser tests
```

---

## Getting Started

You need Node.js 24 or newer and pnpm. Browser tests also need Chrome. The commit checks use `uv` and `actionlint`.

```sh
make install
make dev
```

Open the address Vite prints. The whole game works without API keys.

Run the checks:

```sh
make ai-checks
```

`make coverage` runs the Vitest logic tests in `tests/**/*.test.ts`. It measures `src/**/*.ts`, including untested modules and API handlers. Environment configuration, type declarations, `*.constants.ts` files and literal data declarations are excluded. Each of lines, branches, functions and statements must reach 85% across the measured files. CI passes `coverage/lcov.info` to SonarCloud.

`make test` runs that check, builds the Node app and runs `tests/**/*.spec.ts` with Playwright against the production server. Browser tests cover the Svelte UI separately. To run that build yourself:

```sh
pnpm start
```

It opens on `http://127.0.0.1:3000` by default.

---

## Configuration

Local play uses written testimony and room hints. On Cloud Run, the game uses its attached service account for Gemini and exchanges Google identity tokens for short-lived Claude and OpenAI access tokens.

| Variable          | Default             | Purpose                  |
| ----------------- | ------------------- | ------------------------ |
| `GEMINI_MODEL`    | `gemini-4-neon`     | Caretaker model          |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-6` | Claude model             |
| `OPENAI_MODEL`    | `gpt-6.2-sol`       | Codex model              |
| `HOST`            | `127.0.0.1`         | Address for `pnpm start` |
| `PORT`            | `3000`              | Port for `pnpm start`    |

---

## Deploy

`make deploy` deploys a public service to the selected Google Cloud project. Before the first deployment:

- Create the `the-year-in-pieces` runtime service account. Grant it `aiplatform.endpoints.predict` for Gemini.
- Configure Anthropic and OpenAI to trust Google’s issuer and the numeric subject of that account. Match its email on Anthropic too. Use `https://api.anthropic.com` and `https://api.openai.com/v1/the-year-in-pieces` as the respective audiences. Restrict OpenAI to Responses.
- Copy `.env.example` to `.env.local` and enter the account and federation IDs. The script checks the Google account ID before deployment. Model overrides are optional.
- Grant `roles/run.builder` to the project’s build service account. The deployer needs permission to enable APIs, inspect and act as the runtime account, deploy from source and make the service public.

Cloud Run targets one instance across the service. Temporary overlap can increase the combined AI request budget.

---

## Security

- **Authentication** uses short-lived tokens held in server memory. No provider API keys are required.
- **Spending:** Each server process allows 50 requests per minute per provider across all players. Set a spending limit with each provider too.
- **What providers receive:** Asking the Caretaker sends Gemini your question, the last three exchanges, the last ten actions, your room and the evidence you pocketed or filed. Actions identify the witness you asked, without the question or reply. Each witness gets the question, recent exchanges on that line, its own records and anything you present. A challenge passes the selected statement to the other provider.
- **What stays local:** The browser saves up to three Caretaker exchanges and ten actions with your case. Starting a new case clears both. If another tab changes the save, reload to resume it. Witness conversations stay in the tab. Shared links contain only the board and verdict. Your Spotify link stays in local browser storage, and loading it connects to Spotify.

---

## License

[PolyForm Shield 1.0.0](LICENSE). The source is available, but this is not an open-source license.

Read it, run it, fork it and learn from it. The one thing you can’t do is use it to provide a product that competes with this one, even for free. If you share a copy, include the license and its Required Notice line.

---

## Acknowledgements

Ashley Childress’s earlier _House of Accusations_ inspired the investigation and voting mechanics. This game uses new code, models and artwork.

---

## Author

**Ashley Childress** · [GitHub](https://github.com/anchildress1) · [anchildress1.dev](https://anchildress1.dev)

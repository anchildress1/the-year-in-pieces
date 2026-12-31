# The Year in Pieces

**The Fourth Opinion** is a first-person investigation into a September decision in Ashley Childress’s 2026 project _Happen to Have?_ Follow the evidence through nine rooms, then decide whether Ashley kept four AI reviews after one matched their accuracy.

Ashley Childress’s earlier _House of Accusations_ inspired the investigation and voting mechanics. This game uses new code, models and artwork. The decisions come from project records. The rooms, props, witness dialogue and closing jokes are dramatizations.

## Run locally

Use Node.js 24 or newer. Chrome is required for browser tests.

```sh
npm ci
npm run dev
```

- Walk with WASD, turn with the arrow keys or drag, and press E near a door or exhibit. Touch controls work too. Reduced motion uses individual steps.
- Start at the Gallery masks. Inspect the note and journal independently. Check the accompanying archive for the project and its DEV post.
- Pocket a clue to decide later. File **Proof** for keeping four or **Objection** for merging. Filing is permanent.
- Press B anywhere to open the board. Select two notes to compare them. Close with B, E or Escape to resume in place, or return directly to the Entry Hall.
- Question Claude and Codex on the Parlor telephone. Use **Challenge** to put one witness’s last statement to the other. You can file the cited record, even when the live line is down.
- After one filing, deliver a verdict at the Entry Hall board. Cite an exhibit and select your reason. Both verdicts open the attic. Share a copy of the resulting case file without sending your chat or Spotify link.

For live conversations, copy `.env.example` to the ignored `.env.local`, set the keys and restart the server. Each line works independently. The optional model settings override the defaults in `src/env.ts`.

| Character | Provider           | Server key          | Offline                                |
| --------- | ------------------ | ------------------- | -------------------------------------- |
| Caretaker | Google Gemini      | `GEMINI_API_KEY`    | Room hints and optional browser speech |
| Claude    | Anthropic Messages | `ANTHROPIC_API_KEY` | Written testimony                      |
| Codex     | OpenAI Responses   | `OPENAI_API_KEY`    | Written testimony                      |

The guide receives your question, recent guide dialogue, room and case context. Each witness receives the question, recent exchanges on that line, its own records and any exhibit or statement you explicitly present. A challenge passes the selected statement to the other provider. Chat stays out of local saves and shared links. The game grades the verdict independently.

The workshop holds Carbon Trace, Vestige, a stained-glass sample and an optional Spotify player. Loading a public Spotify share connects to Spotify. The record link stays in local browser storage.

```sh
npm run lint
npm run check
npm test
npm start
```

`npm test` builds the Node app and runs Playwright against a local preview. Set `HOST`, `PORT` and `ORIGIN` for a deployment. Keep all three keys on the server.

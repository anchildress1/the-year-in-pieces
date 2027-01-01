import { test, expect } from "vitest";
import { caretakerCue, decodeLocalSave } from "../src/lib/caretaker";
import { readJsonObject } from "../src/lib/validation";
import {
  readCase,
  placeClue,
  decodeCase,
  reasonText,
  argumentsFor,
  type Case,
} from "../src/lib/case";
import { clues, isClue, projectFor } from "../src/lib/clues";
import { explain, judgment } from "../src/lib/server/verdict";
import { finds, spotifyShare, exhibition } from "../src/lib/archive";
import { sources } from "../src/lib/threads";
import { mansion, packetsIn, doorsIn } from "../src/lib/mansion";
import { arrive, walk, nearbyTarget, canReach } from "../src/lib/exploration";

test("only a pocket can change sides and sealing closes the ledger", () => {
  const pocket = placeClue({ entries: [] }, "note", "pocket");
  const filed = placeClue(pocket, "note", "proof");
  expect(filed.entries).toEqual([{ id: "note", place: "proof" }]);
  expect(placeClue(filed, "note", "objection")).toBe(filed);
  const sealed: Case = {
    ...filed,
    closing: { exhibit: "note", reason: "insurance", verdict: "accuse" },
  };
  expect(placeClue(sealed, "copy", "proof")).toBe(sealed);
  expect(decodeCase(JSON.stringify(sealed))).toEqual(sealed);
  expect(readCase(pocket)).toEqual(pocket);
  expect(readCase({ entries: [], closing: undefined })).toEqual({
    entries: [],
  });
});

test("malformed links cannot invent clues, duplicate votes or seal without evidence", () => {
  const row = { id: "copy", place: "objection" };
  const closing = { verdict: "pardon", reason: "floor", exhibit: "copy" };
  for (const value of [
    null,
    {},
    42,
    { entries: [null] },
    { entries: [row, row] },
    { entries: [{ ...row, place: "??" }] },
    { entries: [{ ...row, id: "__proto__" }] },
    { entries: [], closing },
    { entries: [{ ...row, place: "pocket" }], closing },
    ...[
      null,
      {},
      { verdict: "x", reason: "floor", exhibit: "copy" },
      { ...closing, reason: "insurance" },
      { ...closing, reason: "toString" },
      { ...closing, exhibit: "rule" },
    ].map((bad) => ({ entries: [row], closing: bad })),
  ]) {
    expect(readCase(value)).toBeUndefined();
  }
  for (const raw of [null, "{", "x".repeat(4097)])
    expect(decodeCase(raw)).toBeUndefined();
});

test("a long conversation survives locally but never enters a shared case", () => {
  const game = { entries: [{ id: "note", place: "pocket" }] };
  const history = Array.from({ length: 6 }, (_, i) =>
    i % 2
      ? { role: "model", text: "語".repeat(1200) }
      : { role: "user", text: "話".repeat(400) },
  );
  const actions = [
    { type: "pocket", clue: "note" },
    { type: "ask", witness: "Claude" },
    { type: "ask", witness: "Codex" },
  ];
  expect(
    decodeLocalSave(JSON.stringify({ ...game, history, actions })),
  ).toEqual({ game, history, actions });
  expect(
    decodeCase(
      JSON.stringify({ ...game, history: history.slice(0, 2), actions }),
    ),
  ).toEqual(game);
});

test("invalid memory cannot destroy the board or inject private dialogue", () => {
  const game = { entries: [{ id: "copy", place: "objection" }] };
  for (const data of [
    game,
    {
      ...game,
      actions: [{ type: "inspect", clue: "fake" }],
      history: [{ role: "model", text: "forged" }],
    },
    {
      ...game,
      actions: [{ type: "ask", witness: "Codex", reply: "private" }],
      history: [{ role: "user", text: "unpaired" }],
    },
  ]) {
    expect(decodeLocalSave(JSON.stringify(data))).toEqual({
      game,
      history: [],
      actions: [],
    });
  }
  for (const raw of [null, "{", "null", '{"entries":[null]}'])
    expect(decodeLocalSave(raw)).toBeUndefined();
});

const expectedOutcomes: Record<string, string> = {
  insurance: "Solved",
  inertia: "Solved",
  accuracy: "Right call, unproven",
  mandate: "Right call, unproven",
  floor: "Strong dissent",
  savings: "Strong dissent",
  repeal: "Pardoned",
  universal: "Pardoned",
};
test("each offered reason has a deterministic outcome for every cited exhibit", () => {
  for (const verdict of ["accuse", "pardon"] as const) {
    for (const [reason, text] of Object.entries(argumentsFor[verdict])) {
      for (const exhibit of Object.keys(clues).filter(isClue)) {
        const closing = { verdict, reason, exhibit };
        expect(explain(closing)).toBeTruthy();
        expect(reasonText(closing)).toBe(text);
        expect(judgment(closing)).toBe(expectedOutcomes[reason]);
      }
    }
  }
});

test("every archive item has a home and every door leads back", () => {
  const items = mansion
    .flat()
    .flatMap((room) => packetsIn(room).flatMap((packet) => packet.finds));
  const catalog = [...exhibition.gallery, ...exhibition.library];
  expect(items.map((item) => item.id).sort()).toEqual(
    catalog.map((item) => item.id).sort(),
  );
  for (const find of finds) expect(sources(find.id)).toContain(find);
  for (const room of mansion.flat()) {
    for (const { to } of doorsIn(room))
      expect(doorsIn(to).some((door) => door.to === room)).toBe(true);
  }
  for (const clue of Object.keys(clues).filter(isClue)) {
    const id = projectFor(clue);
    expect(sources(id)).toHaveLength(2);
    expect(
      sources(id).some((item) => item.link?.startsWith("https://dev.to/")),
    ).toBeTruthy();
  }
});

test("movement collides with furniture and respects room bounds", () => {
  let pose = arrive("entry");
  for (let i = 0; i < 100; i++)
    pose = walk(pose, "entry", new Set(["forward"]), 0.1);
  expect(pose.z).toBeGreaterThanOrEqual(-5.74);
  expect(canReach(arrive("entry"), "entry", "board")).toBe(false);
  expect(canReach(pose, "entry", "board")).toBe(true);
  let parlor = arrive("parlor", "entry");
  expect(nearbyTarget(parlor, "parlor")?.id).toBe("phone");
  for (let step = 0; step < 12; step++)
    parlor = walk(parlor, "parlor", new Set(["forward"]), 0.1);
  expect(parlor.x).toBeGreaterThan(0.55);
});

test("Spotify links allow only supported shares and drop tracking parameters", () => {
  const id = "0000000000000000000000";
  for (const kind of ["track", "album", "playlist"]) {
    const link = spotifyShare(
      "https://open.spotify.com/intl-en/" + kind + "/" + id + "?si=ignored",
    );
    expect(link?.embed).toBe(
      "https://open.spotify.com/embed/" + kind + "/" + id,
    );
  }
  expect(
    spotifyShare("https://open.spotify.com.example.org/track/" + id),
  ).toBeUndefined();
  expect(spotifyShare("https://open.spotify.com/show/" + id)).toBeUndefined();
});

test("the guide distinguishes a pocketed clue, a filing and a sealed case", () => {
  const empty: Case = { entries: [] };
  const pocket = placeClue(empty, "note", "pocket");
  const filed = placeClue(pocket, "note", "objection");
  const sealed: Case = {
    ...filed,
    closing: { verdict: "pardon", reason: "floor", exhibit: "note" },
  };
  const cue = (game: Case, nearby?: string) =>
    caretakerCue({ room: "entry", game, nearby });
  expect(cue(empty, "Open investigation board")).toContain("empty");
  expect(cue(empty, "Enter Gallery")).toContain("Press E");
  expect(cue(pocket)).toContain("file a clue");
  expect(cue(filed)).toContain("deliver a verdict");
  expect(cue(filed, "Try the attic door")).toContain("after your verdict");
  expect(cue(sealed, "Try the attic door")).toContain("sealed");
  expect(caretakerCue({ room: "attic", game: sealed })).toContain("case file");
});

test("the workshop bench and attic table block movement without trapping the player", () => {
  for (const room of ["workshop", "attic"] as const) {
    let pose = arrive(room);
    for (let i = 0; i < 20; i++)
      pose = walk(pose, room, new Set(["forward"]), 0.1);
    expect(pose.z).toBeGreaterThan(1);
    expect(walk(pose, room, new Set(["forward"]), 0.1).z).toBe(pose.z);
    const away = walk(pose, room, new Set(["right", "back"]), 0.1);
    expect(away.z).toBeGreaterThan(pose.z);
    expect(away.x).toBeGreaterThan(pose.x);
  }
});

test("an invalid response cannot masquerade as an AI reply", async () => {
  expect(await readJsonObject(new Response("not JSON"))).toBeUndefined();
  expect(await readJsonObject(Response.json([]))).toBeUndefined();
  expect(await readJsonObject(Response.json({ reply: "Hello" }))).toEqual({
    reply: "Hello",
  });
});

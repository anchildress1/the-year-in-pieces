import { isClue, type ClueId } from "./clues";

export type Filing = "proof" | "objection";
export type Place = Filing | "pocket";
export type Verdict = "accuse" | "pardon";

export const argumentsFor = {
  accuse: {
    accuracy:
      "Four caught more crises on Flash, so she paid for higher accuracy.",
    insurance:
      "She paid a small premium in case cost pressure forced a weaker model later.",
    inertia:
      "The split already worked and had been tested. Rebuilding it would save very little.",
    mandate: "She had to keep four because the rule still required it.",
  },
  pardon: {
    repeal: "Deleting the requirement automatically removed three calls.",
    savings:
      "A tested split has value, but the recurring savings justify a change after the tie.",
    floor:
      "A downgrade could be risky, but the model floor already ruled it out. One call sufficed.",
    universal: "One review was just as reliable on every model.",
  },
};
export type Closing = { verdict: Verdict; exhibit: ClueId; reason: string };
export type Entry = { id: ClueId; place: Place };
export type Case = { entries: Entry[]; closing?: Closing };
export const saveKey = "fourth-opinion:v1";

export function filed(game: Case) {
  return game.entries.filter((entry) => entry.place !== "pocket");
}

export function placeClue(game: Case, id: ClueId, place: Place): Case {
  if (game.closing) return game;
  const existing = game.entries.find((entry) => entry.id === id);
  if (!existing) return { entries: [...game.entries, { id, place }] };
  if (existing.place !== "pocket") return game;
  return {
    entries: game.entries.map((entry) =>
      entry.id === id ? { id, place } : entry,
    ),
  };
}

export function reasonText({ verdict, reason }: Closing) {
  const options: Record<string, string> = argumentsFor[verdict];
  return options[reason];
}

// Saves, shared links and verdict requests cross the same trust boundary.
export function readCase(value: unknown): Case | undefined {
  if (
    !value ||
    typeof value !== "object" ||
    !("entries" in value) ||
    !Array.isArray(value.entries)
  )
    return;
  const entries: Entry[] = [];
  for (const row of value.entries) {
    if (!row || !isClue(row.id) || entries.some((entry) => entry.id === row.id))
      return;
    if (
      row.place !== "proof" &&
      row.place !== "objection" &&
      row.place !== "pocket"
    )
      return;
    entries.push({ id: row.id, place: row.place });
  }
  if (!("closing" in value) || value.closing === undefined) return { entries };
  const closing = value.closing;
  if (
    !closing ||
    typeof closing !== "object" ||
    !("verdict" in closing) ||
    !("reason" in closing) ||
    !("exhibit" in closing)
  )
    return;
  const { verdict, reason, exhibit } = closing;
  if (verdict !== "accuse" && verdict !== "pardon") return;
  if (
    typeof reason !== "string" ||
    !Object.hasOwn(argumentsFor[verdict], reason)
  )
    return;
  if (
    !isClue(exhibit) ||
    !filed({ entries }).some((entry) => entry.id === exhibit)
  )
    return;
  return { entries, closing: { verdict, reason, exhibit } };
}

export function decodeCase(raw: string | null) {
  if (!raw || raw.length > 4096) return;
  try {
    return readCase(JSON.parse(raw));
  } catch {
    return;
  }
}

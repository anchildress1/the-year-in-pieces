import { clues, type ClueId } from "./clues";

export const lines = ["Claude", "Codex"] as const;
export type WitnessName = (typeof lines)[number];

export const records = {
  Claude: ["prompts", "policy"],
  Codex: ["sample", "tier"],
} as const satisfies Record<WitnessName, readonly ClueId[]>;

export type RecordId = (typeof records)[WitnessName][number];

export function ownsRecord(name: WitnessName, id: unknown): id is RecordId {
  const allowed: readonly string[] = records[name];
  return typeof id === "string" && allowed.includes(id);
}

export type Exchange = {
  question: string;
  reply: string;
  citation: RecordId;
  model?: string;
};
export type Interviews = Record<WitnessName, Exchange[]>;
export const newInterviews = (): Interviews => ({ Claude: [], Codex: [] });

export const historyLimit = 3;
export const questionLimit = 300;

export type InterviewRequest = {
  witness: WitnessName;
  question: string;
  history: Pick<Exchange, "question" | "reply">[];
  exhibit?: ClueId;
  challenge?: { citation: RecordId; reply: string };
};

export function writtenRecord({
  witness,
  question,
  exhibit,
  challenge,
}: InterviewRequest): RecordId {
  const id = challenge?.citation ?? exhibit;
  const subject = id ? question + " " + clues[id].finding : question;
  if (witness === "Claude") {
    return /rule|cost|bill|kept|ship|money|repeal|policy|merge|price/i.test(
      subject,
    )
      ? "policy"
      : "prompts";
  }
  return /lite|model|tier|cheap|flash|ship|kept/i.test(subject)
    ? "tier"
    : "sample";
}

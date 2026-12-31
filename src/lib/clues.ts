import type { RoomName } from "./mansion";

export const charge =
  "Ashley kept four AI reviews after one matched their accuracy on the model she shipped.";

export const exhibits = {
  gallery: {
    title: "The two masks",
    project: "project-save-the-sun",
    photo: 0,
    scene:
      "A silver wolf and a golden Oracle sit under glass. Two brass nameplates slide on a common rail.",
  },
  control: {
    title: "The crossed-out rule",
    project: "project-happen-to-have",
    photo: 1,
    scene:
      "Two versions of the September policy lie under a hinged sheet of glass.",
  },
  library: {
    title: "The carbon copy",
    project: "project-happen-to-have",
    photo: 2,
    scene:
      "The typewriter holds two instructions. Four calls did better in the first test. Was the test fair?",
  },
  workshop: {
    title: "The dictaphone",
    project: "project-vestige",
    photo: 3,
    scene:
      "A transcription of two recordings is tucked into the notebook. Try both switches.",
  },
  cellar: {
    title: "The bargain reel",
    project: "project-happen-to-have",
    photo: 4,
    scene: "The reel is stamped FLASH. One corner of the label has come loose.",
  },
  back: {
    title: "The printer’s invoice",
    project: "project-commit-chronicles",
    photo: 5,
    scene:
      "Feed the press two repositories. How much evidence does the narrator actually get?",
  },
};
export type ExhibitRoom = keyof typeof exhibits;
export function hasExhibit(room: RoomName): room is ExhibitRoom {
  return Object.hasOwn(exhibits, room);
}

type Clue = {
  title: string;
  room: ExhibitRoom | "parlor";
  finding: string;
  limit: string;
};

export const clues = {
  note: {
    title: "Sköll’s note",
    room: "gallery",
    finding:
      "“Make him reason like a twelve-year-old. Cheaper, too.” In Save the Sun, a fallible opponent makes a better wolf.",
    limit:
      "A mistake that makes a game fun could be disastrous in a safety check.",
  },
  journal: {
    title: "The casting journal",
    room: "gallery",
    finding:
      "A free scripted wolf was rejected. The Oracle got the more capable model to interpret a player’s question. A wrong reading could spoil the whole round.",
    limit:
      "This shows how Ashley priced a mistake in a game. It says nothing directly about the September release.",
  },
  rule: {
    title: "The amended rule",
    room: "control",
    finding:
      "September revision. Combining the checks is permitted. The Flash minimum and the instruction for uncertain cases both survive.",
    limit: "Permission to merge says nothing about whether the code changed.",
  },
  copy: {
    title: "The corrected test",
    room: "library",
    finding:
      "With identical instructions on Flash, the single review and the split review each caught 10 of 10 crises with zero false alarms on the unseen set.",
    limit:
      "A tie on this sample and this model cannot promise a tie on a cheaper model.",
  },
  recording: {
    title: "The two recordings",
    room: "workshop",
    finding:
      "Vestige combined two tasks when splitting bought nothing on the device. Later, it used three independent readings because disagreement itself mattered.",
    limit: "Disagreement serves a different purpose from crisis detection.",
  },
  reel: {
    title: "The Flash-Lite run",
    room: "cellar",
    finding:
      "The combined review on Flash-Lite missed all ten crises and flagged one false alarm. This tier was already forbidden. The separate Lite test used a different sample.",
    limit:
      "These runs cannot measure the benefit of splitting. They show a risk if the model changes.",
  },
  invoice: {
    title: "The 140-line stop",
    room: "back",
    finding:
      "Commit Chronicles caps its main evidence selection at 140 lines. The opening and ending get special treatment. Ashley also put thirteen SQL checks on the generated writing.",
    limit:
      "The ceiling controls a recurring cost. It doesn’t tell you the price of eliminating a safety check.",
  },
  prompts: {
    title: "Claude · Missing words",
    room: "parlor",
    finding:
      "One prompt lacked the instruction for uncertain cases. Restore it before comparing the two designs. I can account for the missing paragraph. Accounting would like a word about the rest.",
    limit:
      "Claude is credited on the correction. Repeating the test is not independent confirmation.",
  },
  policy: {
    title: "Claude · The amendment",
    room: "parlor",
    finding:
      "The requirement for separate calls was struck out. The model floor stayed. $0.0015 was the estimated difference per contribution, not the total bill.",
    limit: "The amendment establishes what was allowed.",
  },
  sample: {
    title: "Codex · The sample",
    room: "parlor",
    finding:
      "I found a selection bug in Commit Chronicles. Before trusting a comparison here, check the sample, model tier and instructions. Repeating a biased selection doesn’t fix it.",
    limit:
      "Codex worked on a different project and cannot attest to this release.",
  },
  tier: {
    title: "Codex · The label",
    room: "parlor",
    finding:
      "Flash and Flash-Lite aren’t the same test bench. If the inputs change too, you can’t tell how much the call split helped. I found a bug in a different repository. Apparently that qualifies me as family.",
    limit: "This is a reading of the evidence, not another test.",
  },
} satisfies Record<string, Clue>;

export type ClueId = keyof typeof clues;
export function isClue(id: unknown): id is ClueId {
  return typeof id === "string" && Object.hasOwn(clues, id);
}
export function projectFor(id: ClueId) {
  const { room } = clues[id];
  if (room === "parlor")
    return id === "sample" || id === "tier"
      ? "project-commit-chronicles"
      : "project-happen-to-have";
  return exhibits[room].project;
}

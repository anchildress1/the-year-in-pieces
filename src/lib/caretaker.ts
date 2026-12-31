import type { RoomName } from "./mansion";
import { filed, type Case } from "./case";
export type CaretakerContext = { room: RoomName; game: Case; nearby?: string };
export type CaretakerTurn = { role: "user" | "model"; text: string };
export const CHAT_LENGTH = 6;
export const QUESTION_LENGTH = 400;

const guidance: Record<RoomName, string> = {
  entry:
    "Four calls cost more. Find out why she might pay. Walk straight to the Gallery, then look left for two masks.",
  gallery: "Lift the masks’ lining. The note and the journal may disagree.",
  parlor:
    "The telephone has two lines. Ask one witness to challenge the other.",
  workshop:
    "Find the leather notebook on the bench. It holds two dictaphone transcripts.",
  cellar: "I’d check the label on that reel before trusting the results.",
  back: "Try a large print job and a small one. Watch the paper feed.",
  library:
    "The carbon copy is on the first table. Compare the two instructions word for word.",
  control: "Under the glass, two versions of a rule. What actually changed?",
  attic: "The panes are lit for your evidence. Your case file is ready.",
};

export function caretakerCue({ room, game, nearby }: CaretakerContext) {
  if (room === "attic") return guidance.attic;
  if (nearby === "Try the attic door" && !game.closing)
    return "The attic opens after your verdict. Use B to return to the board.";
  if (game.closing)
    return "The case is sealed. Open the board to revisit your attic file.";
  if (nearby === "Open investigation board" && !game.entries.length)
    return "The board is empty. Try the Gallery door beside it, or turn west for the Parlor witnesses.";
  if (room === "entry" && game.entries.length) {
    return filed(game).length
      ? "You can deliver a verdict at the board, or keep looking. The Parlor is west."
      : "Your pocket is full of possibilities. Press B to file a clue.";
  }
  if (nearby?.startsWith("Enter ")) return nearby + ". Press E at the door.";
  return guidance[room];
}

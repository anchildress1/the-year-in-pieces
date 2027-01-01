import { roomNames, type RoomName } from "./mansion";
import { isClue, type ClueId } from "./clues";
import { isPlainObject } from "./validation";
import type { WitnessName } from "./interviews";
import { filed, readCase, type Place, type Case } from "./case";
export type CaretakerContext = { room: RoomName; game: Case; nearby?: string };
export type CaretakerTurn = { role: "user" | "model"; text: string };
export type CaretakerChat = {
  history: CaretakerTurn[];
  pending: boolean;
  message: string;
};
export function newChat(history: CaretakerTurn[] = []): CaretakerChat {
  return { history, pending: false, message: "" };
}
export const CHAT_LENGTH = 6;
export const QUESTION_LENGTH = 400;

export type CaretakerAction =
  | { type: "enter"; room: RoomName }
  | { type: "inspect" | Place; clue: ClueId }
  | { type: "ask"; witness: WitnessName };

export type Remember = (action: CaretakerAction) => void;
export const ACTION_LIMIT = 10;

function isAction(item: unknown): item is CaretakerAction {
  if (!isPlainObject(item) || Object.keys(item).length !== 2) return false;
  switch (item.type) {
    case "enter":
      return (
        typeof item.room === "string" && Object.hasOwn(roomNames, item.room)
      );
    case "ask":
      return item.witness === "Claude" || item.witness === "Codex";
    case "inspect":
    case "pocket":
    case "proof":
    case "objection":
      return isClue(item.clue);
    default:
      return false;
  }
}

export function isValidActions(actions: unknown): actions is CaretakerAction[] {
  return (
    Array.isArray(actions) &&
    actions.length <= ACTION_LIMIT &&
    actions.every(isAction)
  );
}

function isTurn(item: unknown): item is CaretakerTurn {
  if (!isPlainObject(item) || Object.keys(item).length !== 2) return false;
  const { role, text } = item;
  return (
    (role === "user" || role === "model") &&
    typeof text === "string" &&
    text.trim().length > 0 &&
    text.length <= (role === "user" ? QUESTION_LENGTH : 1200)
  );
}

export function isValidHistory(history: unknown): history is CaretakerTurn[] {
  if (!Array.isArray(history) || history.length > CHAT_LENGTH) return false;
  if (!history.every(isTurn)) return false;
  for (let index = 0; index < history.length; index += 1) {
    const expected = index % 2 === 0 ? "user" : "model";
    if (history[index].role !== expected) return false;
  }
  return history.length === 0 || history.at(-1)?.role === "model";
}

// Only the local save carries private memory. Shared links decode the case alone.
export function decodeLocalSave(raw: string | null) {
  if (!raw) return;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isPlainObject(data)) return;
    const game = readCase(data);
    if (!game) return;
    return {
      game,
      history: isValidHistory(data.history) ? data.history : [],
      actions: isValidActions(data.actions) ? data.actions : [],
    };
  } catch {
    return;
  }
}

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

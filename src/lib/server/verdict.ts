import type { ClueId } from "../clues";
import type { Closing } from "../case";

export const record =
  "In September 2026, Ashley removed the rule requiring four calls in Happen to Have? and kept all four. The working split had already been tested. She accepted about $0.0015 extra per contribution as insurance against a future move to a cheaper model. On Flash, crisis detection was tied.";

export function judgment({ verdict, reason }: Closing) {
  if (verdict === "accuse") {
    return reason === "insurance" || reason === "inertia"
      ? "Solved"
      : "Right call, unproven";
  }
  return reason === "floor" || reason === "savings"
    ? "Strong dissent"
    : "Pardoned";
}

const inference: Record<ClueId, string> = {
  note: "Sköll was cheap because a mistake made play better. Ask what a mistake costs in a crisis review.",
  journal:
    "Casting the Oracle shows Ashley would spend more when a single wrong interpretation mattered.",
  rule: "The change separated a policy decision from an implementation decision.",
  copy: "The tie removed the measured accuracy advantage. A defense of the split needs another reason.",
  recording:
    "Vestige shows both choices in one product. The value of separate answers depended on the job.",
  reel: "The cheaper tier failed badly. That makes future model choice relevant even though the current model passed.",
  invoice:
    "The press shows Ashley controlled recurring costs while keeping independent checks on output.",
  prompts:
    "Fixing the instructions removed an unfair advantage. The old comparison could no longer justify the bill.",
  policy:
    "Permission to merge made the smaller bill possible, while the model floor limited the downgrade risk.",
  sample:
    "The selection bug is a reason to question whether a sample represents future use.",
  tier: "The witness identified two changing variables. A future downgrade remained a risk with an unknown effect.",
};
export function explain({ exhibit }: Closing) {
  return inference[exhibit];
}

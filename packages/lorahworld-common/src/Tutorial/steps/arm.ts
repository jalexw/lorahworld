// arm.ts — the third step: go to the armoury's door on the terrace, where
// the tutorial's kit is handed out.

import { TUTORIAL_KIT } from "../tutorial-kit";
import type { ITutorialStepDefinition } from "./TutorialStep";

export const ARM_TUTORIAL_STEP: ITutorialStepDefinition = {
  step_id: "arm",
  title: "The armoury",
  instructions: [
    {
      keyboard: "The stone house on the terrace is the armoury. Go round to its door, on its south side.",
      touch: "The stone house on the terrace is the armoury. Go round to its door, on its south side.",
    },
    {
      keyboard: "There is gear waiting for you there.",
      touch: "There is gear waiting for you there.",
    },
  ],
  goal: { kind: "reach", area: "armoury" },
  grants: TUTORIAL_KIT,
  completion_message:
    "You take a sword, a hunting bow with a quiver of arrows, a fire staff and a handful of berries from the armoury's racks.",
};

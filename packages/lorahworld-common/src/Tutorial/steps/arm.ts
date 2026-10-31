// arm.ts — the third step: drop down off the ledges and go south to the
// armoury, where the tutorial's kit is handed out.

import { TUTORIAL_KIT } from "../tutorial-kit";
import type { ITutorialStepDefinition } from "./TutorialStep";

export const ARM_TUTORIAL_STEP: ITutorialStepDefinition = {
  step_id: "arm",
  title: "The armoury",
  instructions: [
    {
      keyboard: "Drop down off the far side of the ledges and head south to the armoury.",
      touch: "Drop down off the far side of the ledges and head south to the armoury.",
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

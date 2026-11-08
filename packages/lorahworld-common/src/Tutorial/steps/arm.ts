// arm.ts — the fourth step: find Captain Brannoc at the armoury's door on
// the terrace, who hands out the tutorial's kit.

import { TUTORIAL_KIT } from "../tutorial-kit";
import type { ITutorialStepDefinition } from "./TutorialStep";

export const ARM_TUTORIAL_STEP: ITutorialStepDefinition = {
  step_id: "arm",
  title: "The armoury",
  instructions: [
    {
      keyboard: "The stone house on the terrace is the armoury. Captain Brannoc waits by its door, on its south side — talk to him.",
      touch: "The stone house on the terrace is the armoury. Captain Brannoc waits by its door, on its south side — talk to him.",
    },
    {
      keyboard: "He has gear waiting for you.",
      touch: "He has gear waiting for you.",
    },
  ],
  goal: { kind: "talk", npc_type_id: "captain_brannoc" },
  grants: TUTORIAL_KIT,
  completion_message:
    "Brannoc hands you a sword, a hunting bow with a quiver of arrows, a fire staff and a handful of berries.",
};

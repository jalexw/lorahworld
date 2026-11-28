// fight.ts — the fourth step: try the armoury's gear on the training yard's
// dummies.

import type { ITutorialStepDefinition } from "./TutorialStep";

/** How many dummies a player knocks down to finish their training. */
export const TUTORIAL_DUMMIES_TO_DEFEAT = 3 as const satisfies number;

export const FIGHT_TUTORIAL_STEP: ITutorialStepDefinition = {
  step_id: "fight",
  title: "The training yard",
  instructions: [
    {
      keyboard: "Pick what you hold with the number keys 1–9 or the mouse wheel. Press I to open your inventory.",
      touch: "Tap a slot of your hotbar to pick what you hold. The inventory button at the top right opens your inventory.",
      gamepad: "Pick what you hold with {hotbar}. Press {inventory} to open your inventory.",
    },
    {
      keyboard:
        "In the fenced yard at the east end of the terrace, knock down the training dummies: click to swing the sword or cast with the staff, hold the click and let go to loose an arrow.",
      touch:
        "In the fenced yard at the east end of the terrace, knock down the training dummies: tap Attack to swing the sword or cast with the staff, hold it and let go to loose an arrow.",
      gamepad:
        "In the fenced yard at the east end of the terrace, knock down the training dummies: pull {attack} to swing the sword or cast with the staff, hold it and let go to loose an arrow.",
    },
  ],
  goal: { kind: "defeat", mob_type_id: "training_dummy", count: TUTORIAL_DUMMIES_TO_DEFEAT },
  completion_message:
    "Well fought! Drop down off the terrace's east end and follow the road to the end of the valley, where Ilsa the seer waits by the rift.",
};

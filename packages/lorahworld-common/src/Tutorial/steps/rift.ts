// rift.ts — the last step: step through the rift out into the world, to
// grow strong and find the Demon King's castle.

import type { ITutorialStepDefinition } from "./TutorialStep";

export const RIFT_TUTORIAL_STEP: ITutorialStepDefinition = {
  step_id: "rift",
  title: "Into the world",
  instructions: [
    {
      keyboard: "Step through the rift at the end of the valley to begin your quest to conquer the Demon King.",
      touch: "Step through the rift at the end of the valley to begin your quest to conquer the Demon King.",
    },
    {
      keyboard: "There is no way back — and what you carry here stays behind: you set out afresh.",
      touch: "There is no way back — and what you carry here stays behind: you set out afresh.",
    },
  ],
  goal: { kind: "rift" },
};

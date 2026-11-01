// rift.ts — the last step: step through the rift out into the world.

import type { ITutorialStepDefinition } from "./TutorialStep";

export const RIFT_TUTORIAL_STEP: ITutorialStepDefinition = {
  step_id: "rift",
  title: "Into the world",
  instructions: [
    {
      keyboard: "Drop down off the terrace's east end, follow the road to the end of the valley and step through the rift to begin your adventure.",
      touch: "Drop down off the terrace's east end, follow the road to the end of the valley and step through the rift to begin your adventure.",
    },
    {
      keyboard: "There is no way back — and what you carry here stays behind: you set out afresh.",
      touch: "There is no way back — and what you carry here stays behind: you set out afresh.",
    },
  ],
  goal: { kind: "rift" },
};

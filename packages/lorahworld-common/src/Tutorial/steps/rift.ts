// rift.ts — the last step: step through the rift out into the world.

import type { ITutorialStepDefinition } from "./TutorialStep";

export const RIFT_TUTORIAL_STEP: ITutorialStepDefinition = {
  step_id: "rift",
  title: "Into the world",
  instructions: [
    {
      keyboard: "Follow the gravel south of the training yard and step through the rift to begin your adventure.",
      touch: "Follow the gravel south of the training yard and step through the rift to begin your adventure.",
    },
    {
      keyboard: "There is no way back — and what you carry here stays behind: you set out afresh.",
      touch: "There is no way back — and what you carry here stays behind: you set out afresh.",
    },
  ],
  goal: { kind: "rift" },
};

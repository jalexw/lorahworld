// jump.ts — the second step: jump up the ledges at the end of the path.

import type { ITutorialStepDefinition } from "./TutorialStep";

export const JUMP_TUTORIAL_STEP: ITutorialStepDefinition = {
  step_id: "jump",
  title: "Up the ledges",
  instructions: [
    {
      keyboard: "Press Space to jump up onto each ledge.",
      touch: "Tap Jump to hop up onto each ledge.",
    },
    {
      keyboard: "Hold Shift as you walk to sprint, and Ctrl (or C) to crouch.",
      touch: "Push the stick to its rim to sprint, and hold Crouch to crouch.",
    },
  ],
  goal: { kind: "reach", area: "ledge_top" },
};

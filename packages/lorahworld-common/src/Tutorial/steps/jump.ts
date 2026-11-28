// jump.ts — the second step: jump up the steps onto the smithy's terrace.

import type { ITutorialStepDefinition } from "./TutorialStep";

export const JUMP_TUTORIAL_STEP: ITutorialStepDefinition = {
  step_id: "jump",
  title: "Up to the terrace",
  instructions: [
    {
      keyboard:
        "Past the windmill the road ends at a walled terrace, too tall to climb. Press Space to jump up its steps.",
      touch:
        "Past the windmill the road ends at a walled terrace, too tall to climb. Tap Jump to hop up its steps.",
      gamepad:
        "Past the windmill the road ends at a walled terrace, too tall to climb. Press {jump} to jump up its steps.",
    },
    {
      keyboard: "Hold Shift as you walk to sprint, and Ctrl (or C) to crouch.",
      touch: "Push the stick to its rim to sprint, and hold Crouch to crouch.",
      gamepad: "Click {sprint} as you walk to sprint, and press {crouch} to crouch (again to stand up).",
    },
  ],
  goal: { kind: "reach", area: "terrace" },
};

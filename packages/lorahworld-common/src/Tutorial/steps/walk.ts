// walk.ts — the first step: find your feet and follow the road into the village.

import type { ITutorialStepDefinition } from "./TutorialStep";

export const WALK_TUTORIAL_STEP: ITutorialStepDefinition = {
  step_id: "walk",
  title: "Find your feet",
  instructions: [
    {
      keyboard: "Walk with W A S D (or the arrow keys) and look around with the mouse.",
      touch: "Push the stick to walk, and drag anywhere on the screen to look around.",
    },
    {
      keyboard: "Follow the dirt road east into the village, to the fountain in its square.",
      touch: "Follow the dirt road east into the village, to the fountain in its square.",
    },
  ],
  goal: { kind: "reach", area: "village_square" },
};

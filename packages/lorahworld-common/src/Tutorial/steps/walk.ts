// walk.ts — the first step: find your feet and follow the path out of the glade.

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
      keyboard: "Follow the gravel path east out of the glade.",
      touch: "Follow the gravel path east out of the glade.",
    },
  ],
  goal: { kind: "reach", area: "glade_exit" },
};

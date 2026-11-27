// wake.ts — the first step: find your feet in the arrival meadow and talk
// to Wren, the scout who found you there.

import type { ITutorialStepDefinition } from "./TutorialStep";

export const WAKE_TUTORIAL_STEP: ITutorialStepDefinition = {
  step_id: "wake",
  title: "A voice in the meadow",
  instructions: [
    {
      keyboard: "Walk with W A S D (or the arrow keys) and look around with the mouse.",
      touch: "Push the stick to walk, and drag anywhere on the screen to look around.",
      gamepad: "Walk with the left stick and look around with the right stick.",
    },
    {
      keyboard: "Wren, the scout who found you, waits beside the road under a gold !. Walk up to her, look at her and right click to talk.",
      touch: "Wren, the scout who found you, waits beside the road under a gold !. Walk up to her, look at her and tap Use to talk.",
      gamepad: "Wren, the scout who found you, waits beside the road under a gold !. Walk up to her, look at her and press {use} to talk.",
    },
    {
      keyboard: "Click a reply — or press its number — to answer.",
      touch: "Tap a reply to answer.",
      gamepad: "Pick a reply with the D-pad and press {confirm} to answer.",
    },
  ],
  goal: { kind: "talk", npc_type_id: "wren" },
};

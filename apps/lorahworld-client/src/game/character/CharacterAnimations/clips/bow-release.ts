"use client";

import type { AnimationClipConfig } from "@/game/character";

// Loosing an arrow, an upper-body clip like the draw it follows (see
// bow-drawing.ts): from full draw the string hand springs back and out past
// the ear as the string leaves it, the bow arm kicks with the shot and holds
// on the target a moment, then both arms come down. The duration must stay
// in sync with BOW_RELEASE_ANIMATION_SECONDS in bow-draw-controller.ts.
const bowRelease: AnimationClipConfig<"bow_release"> = {
  id: "bow_release",
  label: "Loosing an Arrow",
  duration: 0.4,
  loop: false,
  upperBody: true,
  carriesHeldItem: false,
  keyframes: [
    {
      // Full draw, the moment the string slips the fingers
      time: 0,
      transforms: {
        torso: { rotation: [0.05, -0.5, 0] },
        head: { rotation: [0.02, 0.48, 0] },
        armRight: { rotation: [-1.26, 0.01, -0.46] },
        lowerArmRight: { rotation: [-0.44, 0, 0] },
        armLeft: { rotation: [-0.05, 1.91, -0.98] },
        lowerArmLeft: { rotation: [-1.31, 0, 0] },
      },
    },
    {
      // Follow-through: the draw hand flies back past the ear, the bow
      // hand kicks forward with the shot
      time: 0.08,
      transforms: {
        torso: { rotation: [0.03, -0.52, 0] },
        head: { rotation: [0.02, 0.5, 0] },
        armRight: { rotation: [-1.3, 0.01, -0.46] },
        lowerArmRight: { rotation: [-0.3, 0, 0] },
        armLeft: { rotation: [0.31, 1.18, -0.98] },
        lowerArmLeft: { rotation: [-2.37, 0, 0] },
      },
    },
    {
      // Holding on the target a beat
      time: 0.22,
      transforms: {
        torso: { rotation: [0.03, -0.45, 0] },
        head: { rotation: [0.02, 0.42, 0] },
        armRight: { rotation: [-1.2, 0.01, -0.42] },
        lowerArmRight: { rotation: [-0.4, 0, 0] },
        armLeft: { rotation: [0.25, 1.1, -0.8] },
        lowerArmLeft: { rotation: [-2.0, 0, 0] },
      },
    },
    {
      // Arms lowering toward rest; the crossfade back to the movement clip
      // carries them the rest of the way
      time: 0.4,
      transforms: {
        torso: { rotation: [0.03, -0.15, 0] },
        head: { rotation: [0, 0.12, 0] },
        armRight: { rotation: [-0.45, 0, -0.08] },
        lowerArmRight: { rotation: [-0.5, 0, 0] },
        armLeft: { rotation: [0.1, 0, 0.12] },
        lowerArmLeft: { rotation: [-0.35, 0, 0] },
      },
    },
  ],
};

export default bowRelease;

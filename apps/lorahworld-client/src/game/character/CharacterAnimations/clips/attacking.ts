"use client";

import type { AnimationClipConfig } from "@/game/character";

// One-shot melee swing with the right (weapon) arm: wind up over the
// shoulder, snap down and across, then recover. Sign conventions match the
// other clips (character faces +Z; negative arm rotation.x swings forward).
// The duration must stay in sync with MELEE_ACTION_ANIMATION_SECONDS in
// useCombatControls, which decides how long this clip overrides the
// movement animation.
const attacking: AnimationClipConfig<"attacking"> = {
  id: "attacking",
  label: "Attacking",
  duration: 0.35,
  loop: false,
  // The swing is authored from the rest pose; a raised carry arm would
  // over-extend the strike
  carriesHeldItem: false,
  keyframes: [
    {
      // Wind-up: weapon arm raised behind the head, torso coiled
      time: 0,
      transforms: {
        armRight: { rotation: [1.9, 0, -0.35] },
        lowerArmRight: { rotation: [-1.1, 0, 0] },
        armLeft: { rotation: [-0.35, 0, 0.1] },
        lowerArmLeft: { rotation: [-0.3, 0, 0] },
        torso: { rotation: [0.02, 0.35, 0] },
        head: { rotation: [0, -0.25, 0] },
      },
    },
    {
      // Strike: arm snaps down and forward, torso uncoils into the blow
      time: 0.14,
      transforms: {
        armRight: { rotation: [-1.5, 0, -0.1] },
        lowerArmRight: { rotation: [-0.25, 0, 0] },
        armLeft: { rotation: [0.35, 0, 0.1] },
        lowerArmLeft: { rotation: [-0.35, 0, 0] },
        torso: { rotation: [0.14, -0.3, 0] },
        head: { rotation: [0, 0.15, 0] },
      },
    },
    {
      // Follow-through: the swing carries a little past the target
      time: 0.22,
      transforms: {
        armRight: { rotation: [-1.15, 0, 0] },
        lowerArmRight: { rotation: [-0.2, 0, 0] },
        armLeft: { rotation: [0.25, 0, 0.08] },
        lowerArmLeft: { rotation: [-0.3, 0, 0] },
        torso: { rotation: [0.12, -0.32, 0] },
        head: { rotation: [0, 0.15, 0] },
      },
    },
    {
      // Recover toward the idle rest pose
      time: 0.35,
      transforms: {
        armRight: { rotation: [0.05, 0, -0.02] },
        lowerArmRight: { rotation: [-0.12, 0, 0] },
        armLeft: { rotation: [0.05, 0, 0.02] },
        lowerArmLeft: { rotation: [-0.12, 0, 0] },
        torso: { rotation: [0.02, 0, 0] },
        head: { rotation: [0, 0, 0] },
      },
    },
  ],
};

export default attacking;

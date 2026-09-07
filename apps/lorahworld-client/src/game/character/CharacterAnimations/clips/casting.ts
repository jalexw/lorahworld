"use client";

import type { AnimationClipConfig } from "@/game/character";

// One-shot spell cast: both hands draw back and up gathering power, then the
// weapon arm thrusts forward to release. Sign conventions match the other
// clips (character faces +Z; negative arm rotation.x swings forward). The
// duration must stay in sync with CAST_ACTION_ANIMATION_SECONDS in
// useCombatControls.
const casting: AnimationClipConfig<"casting"> = {
  id: "casting",
  label: "Casting",
  duration: 0.45,
  loop: false,
  // The cast is authored from the rest pose; a raised carry arm would
  // over-extend the release thrust
  carriesHeldItem: false,
  keyframes: [
    {
      // Gather: hands drawn back beside the hips, slight crouch of the torso
      time: 0,
      transforms: {
        armRight: { rotation: [0.7, 0, -0.25] },
        lowerArmRight: { rotation: [-0.9, 0, 0] },
        armLeft: { rotation: [0.7, 0, 0.25] },
        lowerArmLeft: { rotation: [-0.9, 0, 0] },
        torso: { rotation: [0.1, 0, 0] },
        head: { rotation: [-0.08, 0, 0] },
      },
    },
    {
      // Charge: arms rise, elbows tucked, power gathered at the chest
      time: 0.16,
      transforms: {
        armRight: { rotation: [0.35, 0, -0.45] },
        lowerArmRight: { rotation: [-1.5, 0, 0] },
        armLeft: { rotation: [0.35, 0, 0.45] },
        lowerArmLeft: { rotation: [-1.5, 0, 0] },
        torso: { rotation: [0.06, 0, 0] },
        head: { rotation: [-0.05, 0, 0] },
      },
    },
    {
      // Release: weapon arm thrusts straight out toward the target
      time: 0.28,
      transforms: {
        armRight: { rotation: [-1.45, 0, -0.05] },
        lowerArmRight: { rotation: [-0.1, 0, 0] },
        armLeft: { rotation: [0.3, 0, 0.2] },
        lowerArmLeft: { rotation: [-0.6, 0, 0] },
        torso: { rotation: [0.05, -0.18, 0] },
        head: { rotation: [0, 0.1, 0] },
      },
    },
    {
      // Recover toward the idle rest pose
      time: 0.45,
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

export default casting;

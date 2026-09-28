"use client";

import type { AnimationClipConfig } from "@/game/character";

// Drawing a bow, an upper-body clip: it plays over the movement clip's legs
// (see animation-layers.ts), so the archer can walk while aiming. The bow
// rides in the right hand (+X in model space; the character faces +Z) and
// the left hand draws the string. Solved against the classic rig's joints
// so the hands land where the bow model's grip and nock sit:
//
// - 0 → BOW_DRAW_RAISE_FRACTION: the bow comes up in front of the chest
//   and the left hand takes the string, the torso turning its bow side
//   toward the target (the head turns back to keep looking down the aim);
// - then to full draw, push-pull: the bow arm straightens toward the
//   target while the draw hand comes back to anchor under the chin.
//
// Authored over one second and played stretched to the archer's real draw
// time (the combat store's playback rate, see bow-draw-controller.ts), so
// its last keyframe lands exactly at full draw, where it holds (a clamped
// one-shot) until the bow is loosed or lowered. The bow model keeps itself
// upright in the character's frame while aimed, so these angles only have
// to put the hands in the right places.
const bowDrawing: AnimationClipConfig<"bow_drawing"> = {
  id: "bow_drawing",
  label: "Drawing a Bow",
  duration: 1,
  loop: false,
  upperBody: true,
  // The draw is authored from the rest pose, not the carry
  carriesHeldItem: false,
  keyframes: [
    {
      // Raising: the bow comes up in front of the chest
      time: 0,
      transforms: {
        torso: { rotation: [0.04, -0.25, 0] },
        head: { rotation: [0, 0.22, 0] },
        armRight: { rotation: [-0.35, -0.65, -0.07] },
        lowerArmRight: { rotation: [-1.24, 0, 0] },
        armLeft: { rotation: [0.4, 2.08, -1.41] },
        lowerArmLeft: { rotation: [-0.87, 0, 0] },
      },
    },
    {
      // Nocked: bow arm bent in front, draw hand on the string, side on
      time: 0.2,
      transforms: {
        torso: { rotation: [0.05, -0.5, 0] },
        head: { rotation: [0.02, 0.48, 0] },
        armRight: { rotation: [-0.66, -0.27, -0.9] },
        lowerArmRight: { rotation: [-1.56, 0, 0] },
        armLeft: { rotation: [0.4, 2.08, -1.41] },
        lowerArmLeft: { rotation: [-0.87, 0, 0] },
      },
    },
    {
      // Full draw: bow arm straight at the target, string anchored under
      // the chin
      time: 1,
      transforms: {
        torso: { rotation: [0.05, -0.5, 0] },
        head: { rotation: [0.02, 0.48, 0] },
        armRight: { rotation: [-1.26, 0.01, -0.46] },
        lowerArmRight: { rotation: [-0.44, 0, 0] },
        armLeft: { rotation: [-0.05, 1.91, -0.98] },
        lowerArmLeft: { rotation: [-1.31, 0, 0] },
      },
    },
  ],
};

export default bowDrawing;

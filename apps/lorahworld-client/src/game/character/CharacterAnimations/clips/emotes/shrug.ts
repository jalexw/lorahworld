import type { AnimationClipConfig } from "@/game/character";
import { UPPER_BODY_REST } from "./emote-poses";

// A shrug: elbows out, forearms up and open, the head tipped to one side —
// who knows? — held a moment, then let go. Upper body only, from the rest
// pose (both hands take part).
const shrugging = {
  torso: { rotation: [-0.06, 0, 0] as [number, number, number] },
  head: { rotation: [-0.05, 0, 0.24] as [number, number, number] },
  armLeft: { rotation: [0.15, 0, -0.55] as [number, number, number] },
  armRight: { rotation: [0.15, 0, 0.55] as [number, number, number] },
  lowerArmLeft: { rotation: [-1.45, 0, 0] as [number, number, number] },
  lowerArmRight: { rotation: [-1.45, 0, 0] as [number, number, number] },
};

const emoteShrug: AnimationClipConfig<"emote_shrug"> = {
  id: "emote_shrug",
  label: "Emote: Shrug",
  duration: 1.3,
  loop: false,
  upperBody: true,
  carriesHeldItem: false,
  keyframes: [
    { time: 0, transforms: UPPER_BODY_REST },
    { time: 0.28, transforms: shrugging },
    {
      // A second, smaller lift of the shoulders
      time: 0.5,
      transforms: {
        ...shrugging,
        armLeft: { rotation: [0.15, 0, -0.62] as [number, number, number] },
        armRight: { rotation: [0.15, 0, 0.62] as [number, number, number] },
        head: { rotation: [-0.05, 0, 0.28] as [number, number, number] },
      },
    },
    { time: 0.85, transforms: shrugging },
    { time: 1.3, transforms: UPPER_BODY_REST },
  ],
};

export default emoteShrug;

import type { AnimationClipConfig } from "@/game/character";
import { REST_ARM_RIGHT, REST_LOWER_ARM, UPPER_BODY_REST } from "./emote-poses";

// Pointing straight ahead with the free hand — over there! — held a beat
// with a little jab, then lowered. Upper body only.
const pointing = (x: number) => ({
  torso: { rotation: [0.04, 0, 0] as [number, number, number] },
  head: { rotation: [0.02, 0, 0] as [number, number, number] },
  armLeft: { rotation: [x, 0, 0.12] as [number, number, number] },
  lowerArmLeft: { rotation: [-0.05, 0, 0] as [number, number, number] },
  armRight: { rotation: REST_ARM_RIGHT },
  lowerArmRight: { rotation: REST_LOWER_ARM },
});

const emotePoint: AnimationClipConfig<"emote_point"> = {
  id: "emote_point",
  label: "Emote: Point",
  duration: 1.5,
  loop: false,
  upperBody: true,
  keyframes: [
    { time: 0, transforms: UPPER_BODY_REST },
    { time: 0.28, transforms: pointing(-1.55) },
    { time: 0.42, transforms: pointing(-1.68) },
    { time: 0.56, transforms: pointing(-1.55) },
    { time: 1.1, transforms: pointing(-1.55) },
    { time: 1.5, transforms: UPPER_BODY_REST },
  ],
};

export default emotePoint;

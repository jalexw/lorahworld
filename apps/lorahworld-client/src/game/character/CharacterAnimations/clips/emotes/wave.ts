import type { AnimationClipConfig } from "@/game/character";
import { REST_ARM_RIGHT, REST_LOWER_ARM, UPPER_BODY_REST } from "./emote-poses";

// A wave of the free hand: the left arm raised out beside the head, the
// forearm swung to and fro three times, then lowered. Upper body only, so
// a character waves on the move; the right hand keeps whatever it carries.
const RAISED_ARM: [number, number, number] = [-0.3, 0, -2.2];
const swing = (z: number) => ({
  torso: { rotation: [0.02, 0, -0.04] as [number, number, number] },
  head: { rotation: [-0.04, 0, -0.08] as [number, number, number] },
  armLeft: { rotation: RAISED_ARM },
  lowerArmLeft: { rotation: [-0.6, 0, z] as [number, number, number] },
  armRight: { rotation: REST_ARM_RIGHT },
  lowerArmRight: { rotation: REST_LOWER_ARM },
});

const emoteWave: AnimationClipConfig<"emote_wave"> = {
  id: "emote_wave",
  label: "Emote: Wave",
  duration: 1.6,
  loop: false,
  upperBody: true,
  keyframes: [
    { time: 0, transforms: UPPER_BODY_REST },
    { time: 0.25, transforms: swing(0) },
    { time: 0.42, transforms: swing(-0.5) },
    { time: 0.6, transforms: swing(0.45) },
    { time: 0.78, transforms: swing(-0.5) },
    { time: 0.96, transforms: swing(0.45) },
    { time: 1.14, transforms: swing(-0.5) },
    { time: 1.3, transforms: swing(0) },
    { time: 1.6, transforms: UPPER_BODY_REST },
  ],
};

export default emoteWave;

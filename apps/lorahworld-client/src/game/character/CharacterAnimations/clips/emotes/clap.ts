import type { AnimationClipConfig } from "@/game/character";
import { UPPER_BODY_REST } from "./emote-poses";

// Applause: both forearms up in front of the chest, the hands meeting four
// times. Upper body only. Both hands take part, so it plays from the rest
// pose (whatever the right hand holds claps along).
const hands = (z: number) => ({
  torso: { rotation: [0.04, 0, 0] as [number, number, number] },
  head: { rotation: [0.06, 0, 0] as [number, number, number] },
  armLeft: { rotation: [-0.9, 0, z] as [number, number, number] },
  armRight: { rotation: [-0.9, 0, -z] as [number, number, number] },
  lowerArmLeft: { rotation: [-1.0, 0, 0] as [number, number, number] },
  lowerArmRight: { rotation: [-1.0, 0, 0] as [number, number, number] },
});
const OPEN = 0.35;
const CLOSED = 0.88;

const emoteClap: AnimationClipConfig<"emote_clap"> = {
  id: "emote_clap",
  label: "Emote: Clap",
  duration: 1.6,
  loop: false,
  upperBody: true,
  carriesHeldItem: false,
  keyframes: [
    { time: 0, transforms: UPPER_BODY_REST },
    { time: 0.22, transforms: hands(OPEN) },
    { time: 0.34, transforms: hands(CLOSED) },
    { time: 0.48, transforms: hands(OPEN) },
    { time: 0.6, transforms: hands(CLOSED) },
    { time: 0.74, transforms: hands(OPEN) },
    { time: 0.86, transforms: hands(CLOSED) },
    { time: 1.0, transforms: hands(OPEN) },
    { time: 1.12, transforms: hands(CLOSED) },
    { time: 1.3, transforms: hands(OPEN) },
    { time: 1.6, transforms: UPPER_BODY_REST },
  ],
};

export default emoteClap;

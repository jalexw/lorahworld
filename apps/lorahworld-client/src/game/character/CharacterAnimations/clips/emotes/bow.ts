import type { AnimationClipConfig } from "@/game/character";
import { STANDING_REST } from "./emote-poses";

// A courteous bow from the waist: the free hand to the chest, the other
// swept back, one foot drawn back a touch, held a beat, then upright again.
const bowing = {
  ...STANDING_REST,
  torso: { position: [0, 0, 0] as [number, number, number], rotation: [0.72, 0, 0] as [number, number, number] },
  head: { rotation: [0.25, 0, 0] as [number, number, number] },
  armLeft: { rotation: [-0.7, 0, 0.55] as [number, number, number] },
  lowerArmLeft: { rotation: [-1.9, 0, 0] as [number, number, number] },
  armRight: { rotation: [0.5, 0, 0.12] as [number, number, number] },
  lowerArmRight: { rotation: [-0.2, 0, 0] as [number, number, number] },
  legRight: { position: [0, 0, 0] as [number, number, number], rotation: [0.16, 0, 0] as [number, number, number] },
  lowerLegRight: { rotation: [0.12, 0, 0] as [number, number, number] },
};

const emoteBow: AnimationClipConfig<"emote_bow"> = {
  id: "emote_bow",
  label: "Emote: Bow",
  duration: 1.8,
  loop: false,
  carriesHeldItem: false,
  keyframes: [
    { time: 0, transforms: STANDING_REST },
    { time: 0.45, transforms: bowing },
    { time: 1.1, transforms: bowing },
    { time: 1.8, transforms: STANDING_REST },
  ],
};

export default emoteBow;

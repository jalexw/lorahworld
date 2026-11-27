import type { AnimationClipConfig } from "@/game/character";
import { STANDING_REST } from "./emote-poses";

// A merry jig, looped until the dancer moves off: hopping from one foot to
// the other with the free knee up, the arms trading places overhead, the
// torso twisting and swaying with the steps. Four beats a bar.
type V = [number, number, number];
const HOP = 0.05;

/** A beat with one knee up (`side` 1: the left, -1: the right) and that arm overhead. */
function kneeUp(side: 1 | -1) {
  const left: boolean = side === 1;
  return {
    ...STANDING_REST,
    body: { position: [0, HOP, 0] as V, rotation: [0, 0, 0] as V },
    torso: { position: [0, 0, 0] as V, rotation: [0.04, 0.25 * side, 0.08 * side] as V },
    head: { rotation: [0, -0.15 * side, -0.1 * side] as V },
    armLeft: { rotation: (left ? [-0.3, 0, -2.4] : [0.1, 0, -0.5]) as V },
    armRight: { rotation: (left ? [0.1, 0, 0.5] : [-0.3, 0, 2.4]) as V },
    lowerArmLeft: { rotation: [left ? -0.6 : -1.2, 0, 0] as V },
    lowerArmRight: { rotation: [left ? -1.2 : -0.6, 0, 0] as V },
    legLeft: { position: [0, 0, 0] as V, rotation: [left ? -0.6 : 0.05, 0, 0] as V },
    legRight: { position: [0, 0, 0] as V, rotation: [left ? 0.05 : -0.6, 0, 0] as V },
    lowerLegLeft: { rotation: [left ? 1.1 : 0.05, 0, 0] as V },
    lowerLegRight: { rotation: [left ? 0.05 : 1.1, 0, 0] as V },
  };
}

/** Both feet down between the hops, the arms passing at shoulder height. */
const bothDown = {
  ...STANDING_REST,
  torso: { position: [0, 0, 0] as V, rotation: [0.06, 0, 0] as V },
  armLeft: { rotation: [-0.8, 0, -1.2] as V },
  armRight: { rotation: [-0.8, 0, 1.2] as V },
  lowerArmLeft: { rotation: [-0.8, 0, 0] as V },
  lowerArmRight: { rotation: [-0.8, 0, 0] as V },
  lowerLegLeft: { rotation: [0.18, 0, 0] as V },
  lowerLegRight: { rotation: [0.18, 0, 0] as V },
  legLeft: { position: [0, 0, 0] as V, rotation: [-0.08, 0, 0] as V },
  legRight: { position: [0, 0, 0] as V, rotation: [-0.08, 0, 0] as V },
};

const emoteDance: AnimationClipConfig<"emote_dance"> = {
  id: "emote_dance",
  label: "Emote: Dance",
  duration: 1.6,
  loop: true,
  carriesHeldItem: false,
  keyframes: [
    { time: 0, transforms: kneeUp(1) },
    { time: 0.4, transforms: bothDown },
    { time: 0.8, transforms: kneeUp(-1) },
    { time: 1.2, transforms: bothDown },
    { time: 1.6, transforms: kneeUp(1) },
  ],
};

export default emoteDance;

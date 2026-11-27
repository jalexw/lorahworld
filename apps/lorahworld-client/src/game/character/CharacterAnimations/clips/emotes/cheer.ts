import type { AnimationClipConfig } from "@/game/character";
import { getBentLegAnkleRise, type IPlayerModelShape } from "@lorahworld/common/player";
import { STANDING_REST } from "./emote-poses";

// A cheer: a quick dip, a hop with both arms flung up beside the head,
// then two fist pumps on landing. The dip's hip drop comes from the rig's
// own legs (like the crouch's), so the feet stay on the ground on every
// build — the clip is a factory of the rig's shape.
const DIP_THIGH = -0.5;
const DIP_KNEE = 1.0;
const HOP_HEIGHT = 0.3;
type V = [number, number, number];

export function createCheerClip(shape: IPlayerModelShape): AnimationClipConfig<"emote_cheer"> {
  const dip: number = -getBentLegAnkleRise(shape, DIP_THIGH, DIP_KNEE);
  const armsUp = (lowerX: number, raise: number) => ({
    armLeft: { rotation: [-0.3, 0, -raise] as V },
    armRight: { rotation: [-0.3, 0, raise] as V },
    lowerArmLeft: { rotation: [lowerX, 0, 0] as V },
    lowerArmRight: { rotation: [lowerX, 0, 0] as V },
  });
  return {
    id: "emote_cheer",
    label: "Emote: Cheer",
    duration: 1.5,
    loop: false,
    carriesHeldItem: false,
    keyframes: [
      { time: 0, transforms: STANDING_REST },
      {
        // The dip: knees bent, arms swung back
        time: 0.18,
        transforms: {
          ...STANDING_REST,
          torso: { position: [0, dip, 0] as V, rotation: [0.16, 0, 0] as V },
          head: { rotation: [-0.1, 0, 0] as V },
          armLeft: { rotation: [0.5, 0, 0.1] as V },
          armRight: { rotation: [0.5, 0, -0.1] as V },
          lowerArmLeft: { rotation: [-0.3, 0, 0] as V },
          lowerArmRight: { rotation: [-0.3, 0, 0] as V },
          legLeft: { position: [0, dip, 0] as V, rotation: [DIP_THIGH, 0, 0] as V },
          legRight: { position: [0, dip, 0] as V, rotation: [DIP_THIGH, 0, 0] as V },
          lowerLegLeft: { rotation: [DIP_KNEE, 0, 0] as V },
          lowerLegRight: { rotation: [DIP_KNEE, 0, 0] as V },
        },
      },
      {
        // The hop: off the ground, arms flung up, looking up
        time: 0.38,
        transforms: {
          ...STANDING_REST,
          body: { position: [0, HOP_HEIGHT, 0] as V, rotation: [0, 0, 0] as V },
          torso: { position: [0, 0, 0] as V, rotation: [-0.08, 0, 0] as V },
          head: { rotation: [-0.22, 0, 0] as V },
          ...armsUp(-0.3, 2.6),
          lowerLegLeft: { rotation: [0.2, 0, 0] as V },
          lowerLegRight: { rotation: [0.2, 0, 0] as V },
        },
      },
      {
        // Landed, arms still up
        time: 0.58,
        transforms: {
          ...STANDING_REST,
          head: { rotation: [-0.15, 0, 0] as V },
          ...armsUp(-0.3, 2.6),
        },
      },
      // Two fist pumps
      { time: 0.76, transforms: { ...STANDING_REST, head: { rotation: [-0.1, 0, 0] as V }, ...armsUp(-1.0, 2.25) } },
      { time: 0.94, transforms: { ...STANDING_REST, head: { rotation: [-0.15, 0, 0] as V }, ...armsUp(-0.3, 2.6) } },
      { time: 1.12, transforms: { ...STANDING_REST, head: { rotation: [-0.1, 0, 0] as V }, ...armsUp(-1.0, 2.25) } },
      { time: 1.5, transforms: STANDING_REST },
    ],
  };
}

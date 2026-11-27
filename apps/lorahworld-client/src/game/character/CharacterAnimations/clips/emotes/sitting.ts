import type { AnimationClipConfig } from "@/game/character";
import { getBentLegAnkleRise, type IPlayerModelShape } from "@lorahworld/common/player";
import { STANDING_REST } from "./emote-poses";

// Sitting on the ground: legs stretched out in front, leaning back on both
// hands, breathing slowly and looking about — and the sitting down that
// leads into it. The seat drops until the hip ball rests on the ground, so
// how far depends on the rig's own legs (and the sit down's squat on the
// rig's legs like the crouch's): both clips are factories of its shape.
type V = [number, number, number];
const THIGH = -1.45;
const KNEE = 0.15;
const SQUAT_THIGH = -1.1;
const SQUAT_KNEE = 1.85;
/** Sinking onto the seat: the thigh near level, the shin swung well forward. */
const SINK_THIGH = -1.3;
const SINK_KNEE = 0.3;
/** How far off the ground the seat still is as it sinks, as a share of the hip height. */
const SINK_SEAT_LIFT = 0.085;

/** How far sitting lowers the hips: from standing to the hip ball on the ground. */
export function getSitHipDrop(shape: IPlayerModelShape): number {
  return shape.torsoBottom.y - shape.rig.legs.hipSphereRadius;
}

/** The seated pose, breathing `breath` (0 exhaled, 1 inhaled) and looking `look` (radians). */
function seated(drop: number, breath: number, look: number) {
  return {
    ...STANDING_REST,
    torso: { position: [0, -drop + 0.015 * breath, 0] as V, rotation: [-0.14 + 0.03 * breath, 0, 0] as V },
    head: { rotation: [0.06 - 0.02 * breath, look, 0] as V },
    armLeft: { rotation: [0.55, 0, -0.25] as V },
    armRight: { rotation: [0.55, 0, 0.25] as V },
    lowerArmLeft: { rotation: [-0.1, 0, 0] as V },
    lowerArmRight: { rotation: [-0.1, 0, 0] as V },
    legLeft: { position: [0, -drop, 0] as V, rotation: [THIGH, 0, -0.08] as V },
    legRight: { position: [0, -drop, 0] as V, rotation: [THIGH, 0, 0.08] as V },
    lowerLegLeft: { rotation: [KNEE, 0, 0] as V },
    lowerLegRight: { rotation: [KNEE, 0, 0] as V },
  };
}

export function createSittingClip(shape: IPlayerModelShape): AnimationClipConfig<"emote_sit"> {
  const drop: number = getSitHipDrop(shape);
  return {
    id: "emote_sit",
    label: "Emote: Sitting",
    duration: 4.0,
    loop: true,
    carriesHeldItem: false,
    keyframes: [
      { time: 0, transforms: seated(drop, 0, 0) },
      { time: 1.0, transforms: seated(drop, 1, 0.2) },
      { time: 2.0, transforms: seated(drop, 0, 0.25) },
      { time: 3.0, transforms: seated(drop, 1, -0.15) },
      { time: 4.0, transforms: seated(drop, 0, 0) },
    ],
  };
}

export function createSittingDownClip(
  shape: IPlayerModelShape,
): AnimationClipConfig<"emote_sit_down"> {
  const drop: number = getSitHipDrop(shape);
  const squat: number = -getBentLegAnkleRise(shape, SQUAT_THIGH, SQUAT_KNEE);
  // Most of the way down, the seat a little off the ground still
  const sink: number = drop - SINK_SEAT_LIFT * shape.torsoBottom.y;
  return {
    id: "emote_sit_down",
    label: "Emote: Sitting Down",
    duration: 0.9,
    loop: false,
    carriesHeldItem: false,
    keyframes: [
      { time: 0, transforms: STANDING_REST },
      {
        // Squatting down, arms out in front for balance
        time: 0.35,
        transforms: {
          ...STANDING_REST,
          torso: { position: [0, squat, 0] as V, rotation: [0.3, 0, 0] as V },
          head: { rotation: [-0.2, 0, 0] as V },
          armLeft: { rotation: [-0.8, 0, -0.1] as V },
          armRight: { rotation: [-0.8, 0, 0.1] as V },
          lowerArmLeft: { rotation: [-0.3, 0, 0] as V },
          lowerArmRight: { rotation: [-0.3, 0, 0] as V },
          legLeft: { position: [0, squat, 0] as V, rotation: [SQUAT_THIGH, 0, -0.08] as V },
          legRight: { position: [0, squat, 0] as V, rotation: [SQUAT_THIGH, 0, 0.08] as V },
          lowerLegLeft: { rotation: [SQUAT_KNEE, 0, 0] as V },
          lowerLegRight: { rotation: [SQUAT_KNEE, 0, 0] as V },
          footLeft: { rotation: [-0.6, 0, 0] as V },
          footRight: { rotation: [-0.6, 0, 0] as V },
        },
      },
      {
        // Sinking onto the seat, the legs already sliding out in front (the
        // shins well past upright, so the feet never dig into the ground on
        // the way), hands reaching back
        time: 0.6,
        transforms: {
          ...seated(sink, 0, 0),
          legLeft: { position: [0, -sink, 0] as V, rotation: [SINK_THIGH, 0, -0.08] as V },
          legRight: { position: [0, -sink, 0] as V, rotation: [SINK_THIGH, 0, 0.08] as V },
          lowerLegLeft: { rotation: [SINK_KNEE, 0, 0] as V },
          lowerLegRight: { rotation: [SINK_KNEE, 0, 0] as V },
        },
      },
      // Settled: the sitting clip's first pose
      { time: 0.9, transforms: seated(drop, 0, 0) },
    ],
  };
}

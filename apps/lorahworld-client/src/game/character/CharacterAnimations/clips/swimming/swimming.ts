import type { AnimationClipConfig } from "@/game/character/CharacterAnimations/AnimationClipConfig";
import { SWIM_SPEED_MULTIPLIER, WALK_SPEED } from "@lorahworld/common/physics";
import type { IPlayerModelShape } from "@lorahworld/common/player";
import { BREASTSTROKE_LEAN, swimBodyPlacement, type V3 } from "./swim-poses";

// Swimming along: a breaststroke with the head up. The body lies forward
// in the water (`swimBodyPlacement`), eyes just over the surface; the arms
// reach out ahead, sweep out and round under the chest and shoot forward
// again, while the legs draw up and kick back together. Drawn for the
// swimming speed, so the stroke quickens with a faster swimmer like a
// stride does. The legs open the cycle with the left a touch ahead, like
// every locomotion clip's.

const DURATION = 1.1;

interface IStroke {
  /** The arms' swing up in front (body frame), spread and elbow bend. */
  reach: number;
  spread: number;
  elbow: number;
  /** The legs' draw (thigh toward the belly) and the shins' fold. */
  thigh: number;
  shin: number;
  bob: number;
}

const GLIDE: IStroke = { reach: 2.45, spread: 0.18, elbow: -0.1, thigh: 0.02, shin: 0.05, bob: 0 };
const PULL: IStroke = { reach: 1.45, spread: 0.95, elbow: -1.05, thigh: -0.75, shin: 1.55, bob: 0.03 };
const TUCK: IStroke = { reach: 1.95, spread: 0.1, elbow: -1.75, thigh: -0.55, shin: 0.75, bob: 0.05 };
const SHOOT: IStroke = { reach: 2.3, spread: 0.12, elbow: -0.45, thigh: 0.08, shin: 0.1, bob: 0.02 };

export function createSwimmingClip(shape: IPlayerModelShape): AnimationClipConfig<"swimming"> {
  const body = swimBodyPlacement(shape, BREASTSTROKE_LEAN);
  const pose = (time: number, stroke: IStroke): AnimationClipConfig["keyframes"][number] => ({
    time,
    transforms: {
      body: { position: body.position, rotation: body.rotation },
      torso: { position: [0, stroke.bob, 0] as V3, rotation: [0.05, 0, 0] as V3 },
      // Looking ahead over the water
      head: { rotation: [-0.8, 0, 0] as V3 },
      armLeft: { rotation: [-stroke.reach, 0, -stroke.spread] as V3 },
      armRight: { rotation: [-stroke.reach, 0, stroke.spread] as V3 },
      lowerArmLeft: { rotation: [stroke.elbow, 0, 0] as V3 },
      lowerArmRight: { rotation: [stroke.elbow, 0, 0] as V3 },
      legLeft: { position: [0, 0, 0] as V3, rotation: [stroke.thigh - 0.04, 0, 0] as V3 },
      legRight: { position: [0, 0, 0] as V3, rotation: [stroke.thigh + 0.04, 0, 0] as V3 },
      lowerLegLeft: { rotation: [stroke.shin, 0, 0] as V3 },
      lowerLegRight: { rotation: [stroke.shin, 0, 0] as V3 },
      footLeft: { rotation: [0.6, 0, 0] as V3 },
      footRight: { rotation: [0.6, 0, 0] as V3 },
    },
  });
  return {
    id: "swimming",
    label: "Swimming",
    duration: DURATION,
    loop: true,
    carriesHeldItem: false,
    groundSpeed: WALK_SPEED * SWIM_SPEED_MULTIPLIER,
    keyframes: [
      pose(0, GLIDE),
      pose(0.35, PULL),
      pose(0.55, TUCK),
      pose(0.8, SHOOT),
      pose(DURATION, GLIDE),
    ],
  };
}

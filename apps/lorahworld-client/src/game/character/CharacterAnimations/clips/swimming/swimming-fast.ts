import type { AnimationClipConfig } from "@/game/character/CharacterAnimations/AnimationClipConfig";
import {
  SPRINT_SPEED_MULTIPLIER,
  SWIM_SPEED_MULTIPLIER,
  WALK_SPEED,
} from "@lorahworld/common/physics";
import type { IPlayerModelShape } from "@lorahworld/common/player";
import { CRAWL_LEAN, swimBodyPlacement, type V3 } from "./swim-poses";

// Sprint-swimming: a front crawl, lying flatter in the water than the
// breaststroke, the head up to see ahead. The arms take turns — one reaches
// ahead and pulls back under the body while the other swings over the top
// with the elbow high — and the legs flutter, four kicks a cycle, the left
// opening it a touch ahead like every locomotion clip's. Drawn for the
// sprint-swimming speed.

const DURATION = 0.9;

/** One arm's pose through the stroke: swing up in front, spread, elbow bend. */
interface IArm {
  reach: number;
  spread: number;
  elbow: number;
}

const ARM_REACH: IArm = { reach: 2.8, spread: 0.15, elbow: -0.1 };
const ARM_PULL: IArm = { reach: 1.55, spread: 0.05, elbow: -0.75 };
const ARM_PUSH: IArm = { reach: 0.55, spread: 0.18, elbow: -0.1 };
const ARM_RECOVER: IArm = { reach: 1.7, spread: 1.15, elbow: -1.6 };

/** The left arm's quarter-cycle poses; the right is half a cycle behind. */
const STROKE: readonly IArm[] = [ARM_REACH, ARM_PULL, ARM_PUSH, ARM_RECOVER];

const KICK = 0.28;

export function createSwimmingFastClip(shape: IPlayerModelShape): AnimationClipConfig<"swimming_fast"> {
  const body = swimBodyPlacement(shape, CRAWL_LEAN);
  const pose = (quarter: number): AnimationClipConfig["keyframes"][number] => {
    const left = STROKE[quarter % 4]!;
    const right = STROKE[(quarter + 2) % 4]!;
    // Four kicks a cycle: the left leg down on the even quarters
    const kick: number = quarter % 2 === 0 ? -KICK : KICK;
    return {
      time: (quarter * DURATION) / 4,
      transforms: {
        body: { position: body.position, rotation: body.rotation },
        torso: { position: [0, 0, 0] as V3, rotation: [0.04, quarter % 4 < 2 ? 0.12 : -0.12, 0] as V3 },
        head: { rotation: [-0.95, 0, 0] as V3 },
        armLeft: { rotation: [-left.reach, 0, -left.spread] as V3 },
        armRight: { rotation: [-right.reach, 0, right.spread] as V3 },
        lowerArmLeft: { rotation: [left.elbow, 0, 0] as V3 },
        lowerArmRight: { rotation: [right.elbow, 0, 0] as V3 },
        legLeft: { position: [0, 0, 0] as V3, rotation: [kick, 0, 0] as V3 },
        legRight: { position: [0, 0, 0] as V3, rotation: [-kick, 0, 0] as V3 },
        lowerLegLeft: { rotation: [kick < 0 ? 0.1 : 0.35, 0, 0] as V3 },
        lowerLegRight: { rotation: [kick < 0 ? 0.35 : 0.1, 0, 0] as V3 },
        footLeft: { rotation: [0.7, 0, 0] as V3 },
        footRight: { rotation: [0.7, 0, 0] as V3 },
      },
    };
  };
  return {
    id: "swimming_fast",
    label: "Swimming (Front Crawl)",
    duration: DURATION,
    loop: true,
    carriesHeldItem: false,
    groundSpeed: WALK_SPEED * SWIM_SPEED_MULTIPLIER * SPRINT_SPEED_MULTIPLIER,
    keyframes: [pose(0), pose(1), pose(2), pose(3), { ...pose(0), time: DURATION }],
  };
}

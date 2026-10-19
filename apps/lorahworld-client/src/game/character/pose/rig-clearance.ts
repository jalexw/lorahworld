// rig-clearance.ts
//
// The bearer's body as simple volumes on a posed `rig-skeleton`: the head
// (the cranium's ellipsoid, the hair and hats fitted to it), the lofted
// torso (its own rings, `body/torso-profile.ts`), the shoulder balls and
// each limb as a capsule. `findBodyIntrusion` says whether — and how deep
// — any of a set of points (a held weapon's silhouette, posed) reaches
// inside one, so the animation tests can insist that a carried sword never
// passes through its bearer's shoulder, nor a strike through their head.

import { Vector3 } from "three";
import type { BodyType, IPlayerModelShape } from "@lorahworld/common/player";
import {
  createTorsoRings,
  createTorsoShapeInput,
  torsoRingAt,
  type TorsoRing,
} from "@/game/character/CharacterModel/body/torso-profile";
import { rigPositionOf, type IRigSkeleton } from "./rig-skeleton";

export const bodyVolumeIds = [
  "head",
  "torso",
  "shoulderLeft",
  "shoulderRight",
  "upperArmLeft",
  "upperArmRight",
  "forearmLeft",
  "thighLeft",
  "thighRight",
  "shinLeft",
  "shinRight",
] as const satisfies readonly string[];

export type BodyVolumeId = (typeof bodyVolumeIds)[number];

export interface IBodyIntrusion {
  readonly volume: BodyVolumeId;
  /** How deep the point (with its radius) reaches in. */
  readonly depth: number;
  /** Which of the points it was. */
  readonly pointIndex: number;
}

/** Distance from `point` to the segment `a`–`b`. */
function distanceToSegment(point: Vector3, a: Vector3, b: Vector3): number {
  const ab = b.clone().sub(a);
  const lengthSq: number = ab.lengthSq();
  const t: number =
    lengthSq === 0 ? 0 : Math.min(1, Math.max(0, point.clone().sub(a).dot(ab) / lengthSq));
  return a.clone().addScaledVector(ab, t).distanceTo(point);
}

/** The body's volumes for a posed skeleton, as depth-of-intrusion tests. */
export function createBodyVolumes(
  skeleton: IRigSkeleton,
  shape: IPlayerModelShape,
  bodyType: BodyType,
  headScale: number = 1,
): Record<BodyVolumeId, (point: Vector3, radius: number) => number> {
  skeleton.root.updateMatrixWorld(true);
  const { rig } = shape;
  const { joints } = skeleton;
  const at = (node: Parameters<typeof rigPositionOf>[0]): Vector3 => rigPositionOf(node);
  const rings: readonly TorsoRing[] = createTorsoRings(createTorsoShapeInput(shape, bodyType));
  const headRadius: number = rig.head.radius * rig.head.scale * headScale;
  const headDepth: number = headRadius * rig.head.depth;

  const sphere = (center: Vector3, radius: number) => (point: Vector3, r: number): number =>
    radius + r - point.distanceTo(center);
  const capsule = (a: Vector3, b: Vector3, radius: number) => (point: Vector3, r: number): number =>
    radius + r - distanceToSegment(point, a, b);

  const shoulderRadius: number = rig.arms.shoulderSphereRadius[bodyType];
  const upperArmRadius: number = rig.arms.upperArm[bodyType].top;
  const thighRadius: number = rig.legs.thigh.top;
  const shinRadius: number = rig.legs.shin.top;

  return {
    head: (point, r) => {
      const local = skeleton.head.worldToLocal(point.clone());
      const scaled = Math.hypot(
        local.x / (headRadius + r),
        local.y / (headRadius + r),
        local.z / (headDepth + r),
      );
      return (1 - scaled) * headDepth;
    },
    torso: (point, r) => {
      const local = skeleton.torso.worldToLocal(point.clone());
      const first = rings[0]!;
      const last = rings[rings.length - 1]!;
      if (local.y < first.y - r || local.y > last.y + r) {
        return -1;
      }
      const ring = torsoRingAt(rings, local.y);
      const reach: number = local.z >= ring.z ? ring.front : ring.back;
      const scaled = Math.hypot(local.x / (ring.halfWidth + r), (local.z - ring.z) / (reach + r));
      return (1 - scaled) * Math.min(ring.halfWidth, reach);
    },
    shoulderLeft: sphere(at(joints.shoulderLeft), shoulderRadius),
    shoulderRight: sphere(at(joints.shoulderRight), shoulderRadius),
    upperArmLeft: capsule(at(joints.shoulderLeft), at(joints.elbowLeft), upperArmRadius),
    upperArmRight: capsule(at(joints.shoulderRight), at(joints.elbowRight), upperArmRadius),
    forearmLeft: capsule(at(joints.elbowLeft), at(joints.handLeft), rig.arms.forearm.top),
    thighLeft: capsule(at(joints.hipLeft), at(joints.kneeLeft), thighRadius),
    thighRight: capsule(at(joints.hipRight), at(joints.kneeRight), thighRadius),
    shinLeft: capsule(at(joints.kneeLeft), at(joints.ankleLeft), shinRadius),
    shinRight: capsule(at(joints.kneeRight), at(joints.ankleRight), shinRadius),
  };
}

/**
 * The deepest intrusion of any of `points` (rig space, each `radius` thick)
 * into the given body volumes, or null when every one keeps clear.
 */
export function findBodyIntrusion(
  volumes: Readonly<Record<BodyVolumeId, (point: Vector3, radius: number) => number>>,
  points: readonly Vector3[],
  radius: number,
  volumeIds: readonly BodyVolumeId[] = bodyVolumeIds,
): IBodyIntrusion | null {
  let deepest: IBodyIntrusion | null = null;
  for (const volume of volumeIds) {
    const test = volumes[volume];
    points.forEach((point, pointIndex) => {
      const depth: number = test(point, radius);
      if (depth > 0 && (deepest === null || depth > deepest.depth)) {
        deepest = { volume, depth, pointIndex };
      }
    });
  }
  return deepest;
}

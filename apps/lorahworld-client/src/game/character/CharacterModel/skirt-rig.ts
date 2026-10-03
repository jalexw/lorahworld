import type { Object3D } from "three";
import BodyParts from "./CharacterBodyPartEnum";
import { CHARACTER_RIG_NAME } from "./character-rig-name";
import type { ISkirtLegPose } from "./body/skirt-pose";

/** The animated groups a skirt follows: the torso it hangs from and the legs inside it. */
export interface ISkirtRig {
  readonly torso: Object3D;
  readonly legLeft: Object3D;
  readonly legRight: Object3D;
  readonly lowerLegLeft: Object3D;
  readonly lowerLegRight: Object3D;
}

function findAncestorNamed(object: Object3D, name: string): Object3D | null {
  let current: Object3D | null = object.parent;
  while (current) {
    if (current.name === name) {
      return current;
    }
    current = current.parent;
  }
  return null;
}

/**
 * The rig groups around a skirt hung inside a character's torso: up to the
 * torso group and the rig, then down to its named legs (the same names
 * the animation clips target). Null until the skirt is mounted in a rig.
 */
export function findSkirtRig(skirt: Object3D): ISkirtRig | null {
  const torso = findAncestorNamed(skirt, BodyParts.torso);
  const rig = findAncestorNamed(skirt, CHARACTER_RIG_NAME);
  if (!torso || !rig) {
    return null;
  }
  const legLeft = rig.getObjectByName(BodyParts.legLeft);
  const legRight = rig.getObjectByName(BodyParts.legRight);
  const lowerLegLeft = rig.getObjectByName(BodyParts.lowerLegLeft);
  const lowerLegRight = rig.getObjectByName(BodyParts.lowerLegRight);
  if (!legLeft || !legRight || !lowerLegLeft || !lowerLegRight) {
    return null;
  }
  return { torso, legLeft, legRight, lowerLegLeft, lowerLegRight };
}

/**
 * Read the legs' swing relative to the torso into `out` (reused every
 * frame): the thighs hang from the rig, the skirt from the torso, so the
 * torso's lean comes off the thighs' angle.
 */
export function readSkirtLegPose(rig: ISkirtRig, out: ISkirtLegPose): void {
  const lean: number = rig.torso.rotation.x;
  out.left.thigh = rig.legLeft.rotation.x - lean;
  out.left.knee = rig.lowerLegLeft.rotation.x;
  out.right.thigh = rig.legRight.rotation.x - lean;
  out.right.knee = rig.lowerLegRight.rotation.x;
}

/** Whether two poses are the same to within a hair (an idle skirt is left alone). */
export function isSameSkirtLegPose(a: ISkirtLegPose, b: ISkirtLegPose): boolean {
  const epsilon: number = 1e-4;
  return (
    Math.abs(a.left.thigh - b.left.thigh) < epsilon &&
    Math.abs(a.left.knee - b.left.knee) < epsilon &&
    Math.abs(a.right.thigh - b.right.thigh) < epsilon &&
    Math.abs(a.right.knee - b.right.knee) < epsilon
  );
}

export function createSkirtLegPose(): ISkirtLegPose {
  return { left: { thigh: 0, knee: 0 }, right: { thigh: 0, knee: 0 } };
}

export function copySkirtLegPose(from: ISkirtLegPose, to: ISkirtLegPose): void {
  to.left.thigh = from.left.thigh;
  to.left.knee = from.left.knee;
  to.right.thigh = from.right.thigh;
  to.right.knee = from.right.knee;
}

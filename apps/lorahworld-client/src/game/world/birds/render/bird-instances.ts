// bird-instances.ts
//
// Turns a bird's pose into instance matrices: the body placed, headed,
// pitched and banked (scaled by how much of it shows), and each wing
// turned at its shoulder hinge — raised or lowered through its beat, or
// folded back along the body when perched. Every kind has one
// InstancedMesh of bodies and one of each wing; a frame appends each bird
// drawn to its kind's meshes and then sets their counts, hiding a kind's
// meshes outright when none of it is about. Scratch objects are reused, so
// drawing allocates nothing.

import { Euler, Matrix4, Quaternion, Vector3, type InstancedMesh } from "three";
import type { IBirdPose } from "../bird-pose";

/** The most birds of one kind drawn at once. */
export const MAX_BIRDS_PER_KIND = 128 as const satisfies number;
/** A folded wing: turned back along the body, drooping a little, its span tucked short. */
export const FOLDED_WING_YAW = 1.35 as const satisfies number;
export const FOLDED_WING_DROOP = -0.15 as const satisfies number;
export const FOLDED_WING_SPAN = 0.55 as const satisfies number;

export interface IBirdKindMeshes {
  body: InstancedMesh | null;
  left: InstancedMesh | null;
  right: InstancedMesh | null;
  /** The +x wing's hinge on the body (the -x wing's mirrored). */
  readonly hinge: readonly [number, number, number];
  /** Birds written this frame. */
  count: number;
}

export interface IBirdMatrixScratch {
  readonly euler: Euler;
  readonly quaternion: Quaternion;
  readonly position: Vector3;
  readonly scale: Vector3;
  readonly local: Matrix4;
  readonly body: Matrix4;
  readonly left: Matrix4;
  readonly right: Matrix4;
}

export function createBirdMatrixScratch(): IBirdMatrixScratch {
  return {
    euler: new Euler(),
    quaternion: new Quaternion(),
    position: new Vector3(),
    scale: new Vector3(),
    local: new Matrix4(),
    body: new Matrix4(),
    left: new Matrix4(),
    right: new Matrix4(),
  };
}

/** One wing's matrix: the body's, then the shoulder's turn (side +1 for the +x wing). */
function composeWing(pose: IBirdPose, hinge: readonly [number, number, number], side: 1 | -1, s: IBirdMatrixScratch, out: Matrix4): void {
  const fold: number = Math.max(0, Math.min(1, pose.fold));
  const angle: number = pose.flap * (1 - fold) + FOLDED_WING_DROOP * fold;
  // Turned back at the shoulder (about y), then raised or lowered (about the body's length)
  s.euler.set(0, side * FOLDED_WING_YAW * fold, side * angle, "YZX");
  s.quaternion.setFromEuler(s.euler);
  s.position.set(side * hinge[0], hinge[1], hinge[2]);
  s.scale.set(1 - (1 - FOLDED_WING_SPAN) * fold, 1, 1);
  s.local.compose(s.position, s.quaternion, s.scale);
  out.multiplyMatrices(s.body, s.local);
}

/** The body's and both wings' matrices for a pose, into the scratch's `body`, `left` and `right`. */
export function composeBirdMatrices(pose: IBirdPose, hinge: readonly [number, number, number], s: IBirdMatrixScratch): void {
  // Nose up is a negative turn about x; the bank turns it about its length first
  s.euler.set(-pose.pitch, pose.yaw, pose.roll, "YXZ");
  s.quaternion.setFromEuler(s.euler);
  s.position.set(pose.x, pose.y, pose.z);
  const size: number = Math.max(0, pose.scale);
  s.scale.set(size, size, size);
  s.body.compose(s.position, s.quaternion, s.scale);
  composeWing(pose, hinge, 1, s, s.right);
  composeWing(pose, hinge, -1, s, s.left);
}

/** Append a pose to a kind's meshes; false when it does not show or they are full. */
export function writeBirdInstance(meshes: IBirdKindMeshes, pose: IBirdPose, s: IBirdMatrixScratch): boolean {
  const { body, left, right } = meshes;
  if (!body || !left || !right || pose.scale <= 0.01 || meshes.count >= MAX_BIRDS_PER_KIND) {
    return false;
  }
  composeBirdMatrices(pose, meshes.hinge, s);
  body.setMatrixAt(meshes.count, s.body);
  left.setMatrixAt(meshes.count, s.left);
  right.setMatrixAt(meshes.count, s.right);
  meshes.count++;
  return true;
}

/** Floats per instance matrix. */
const MATRIX_FLOATS = 16;

function finishMesh(mesh: InstancedMesh | null, count: number): void {
  if (!mesh) {
    return;
  }
  mesh.count = count;
  mesh.visible = count > 0;
  if (count > 0) {
    // Upload only the instances written this frame
    mesh.instanceMatrix.clearUpdateRanges();
    mesh.instanceMatrix.addUpdateRange(0, count * MATRIX_FLOATS);
    mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Set a kind's meshes to this frame's birds (hidden when there are none). */
export function finishBirdInstances(meshes: IBirdKindMeshes): void {
  finishMesh(meshes.body, meshes.count);
  finishMesh(meshes.left, meshes.count);
  finishMesh(meshes.right, meshes.count);
}

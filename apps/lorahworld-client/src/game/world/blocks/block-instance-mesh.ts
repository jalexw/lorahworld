import { InstancedMesh, Matrix4, Quaternion, Sphere, Vector3 } from "three";
import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { blockInstancePlacementOf } from "./block-instance-groups";
import {
  planBlockInstanceLayout,
  type IBlockInstanceLayoutPlan,
} from "./block-instance-layout";

const _matrix = new Matrix4();
const _position = new Vector3();
const _rotation = new Quaternion();
const _scale = new Vector3();
const _up = new Vector3(0, 1, 0);
const _sphere = new Sphere();

/** Floats per instance matrix. */
const MATRIX_FLOATS = 16 as const satisfies number;

export type TBlockGroundLift = (block: WorldBlockDefinition) => number;

function writeSegment(
  mesh: InstancedMesh,
  blocks: readonly WorldBlockDefinition[],
  offset: number,
  groundLift: TBlockGroundLift | undefined,
  widenSphere: boolean,
): void {
  const geometry = mesh.geometry;
  if (widenSphere && geometry.boundingSphere === null) {
    geometry.computeBoundingSphere();
  }
  for (let i = 0; i < blocks.length; i++) {
    const placement = blockInstancePlacementOf(blocks[i]!);
    _position.set(...placement.position);
    if (groundLift) {
      _position.y += groundLift(blocks[i]!);
    }
    _rotation.setFromAxisAngle(_up, placement.yaw);
    _scale.setScalar(placement.scale);
    _matrix.compose(_position, _rotation, _scale);
    mesh.setMatrixAt(offset + i, _matrix);
    if (widenSphere) {
      mesh.boundingSphere!.union(_sphere.copy(geometry.boundingSphere!).applyMatrix4(_matrix));
    }
  }
}

/**
 * Bring a mesh's instances from the layout it holds to the plan's — moved
 * segments copied within the buffer, new ones written, placement from
 * `computeBlockInstancePlacement` (cached per block definition), lifted by
 * `groundLift` when given (ground cover on smooth terrain, see
 * `block-ground-lift.ts`) — set the draw count, and upload only the
 * instances from the first change on.
 *
 * The bounding sphere is what three.js frustum-culls the *whole* mesh
 * against. An InstancedMesh computes it lazily, once, from whatever
 * instances exist at that moment, and never refreshes it on its own — so
 * without keeping it current the sphere stays wrapped around the blocks of
 * the first chunk that arrived, and every block streamed in later gets
 * culled together with it whenever that first cluster leaves the camera's
 * view: whole stands of trees popping in and out as the player looks
 * around. New instances widen it; when a segment leaves it is recomputed
 * (so it shrinks back) — eviction's job, off the streaming path.
 */
export function applyBlockInstanceLayoutPlan(
  mesh: InstancedMesh,
  plan: IBlockInstanceLayoutPlan,
  groundLift?: TBlockGroundLift,
): void {
  const array = mesh.instanceMatrix.array as Float32Array;
  for (const { from, to, count } of plan.moves) {
    array.copyWithin(to * MATRIX_FLOATS, from * MATRIX_FLOATS, (from + count) * MATRIX_FLOATS);
  }
  const recompute: boolean = plan.removed || mesh.boundingSphere === null || mesh.count === 0;
  for (const { segment, offset } of plan.writes) {
    writeSegment(mesh, segment, offset, groundLift, !recompute);
  }
  const count: number = plan.layout.count;
  mesh.count = count;
  if (plan.dirty_from < count) {
    const attribute = mesh.instanceMatrix;
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(plan.dirty_from * MATRIX_FLOATS, (count - plan.dirty_from) * MATRIX_FLOATS);
    attribute.needsUpdate = true;
  }
  if (recompute) {
    mesh.computeBoundingSphere();
  }
}

/**
 * Write one instance per block into the mesh from scratch (see
 * {@link applyBlockInstanceLayoutPlan}, which this plans for a fresh buffer).
 */
export function writeBlockInstances(
  mesh: InstancedMesh,
  blocks: readonly WorldBlockDefinition[],
  groundLift?: TBlockGroundLift,
): void {
  mesh.count = 0;
  applyBlockInstanceLayoutPlan(mesh, planBlockInstanceLayout(null, [blocks]), groundLift);
}

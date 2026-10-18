import { InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { blockInstancePlacementOf } from "./block-instance-groups";

const _matrix = new Matrix4();
const _position = new Vector3();
const _rotation = new Quaternion();
const _scale = new Vector3();
const _up = new Vector3(0, 1, 0);

/**
 * Write one instance per block into the mesh — placement from
 * `computeBlockInstancePlacement`, cached per block definition, lifted by
 * `groundLift` when given (ground cover on smooth terrain, see
 * `block-ground-lift.ts`) — set its
 * draw count, and recompute its bounding sphere from the instances actually
 * written.
 *
 * The bounding sphere is what three.js frustum-culls the *whole* mesh
 * against. An InstancedMesh computes it lazily, once, from whatever
 * instances exist at that moment, and never refreshes it on its own — so
 * without the explicit recompute the sphere stays wrapped around the blocks
 * of the first chunk that arrived, and every block streamed in later gets
 * culled together with it whenever that first cluster leaves the camera's
 * view: whole stands of trees popping in and out as the player looks around.
 */
export function writeBlockInstances(
  mesh: InstancedMesh,
  blocks: readonly WorldBlockDefinition[],
  groundLift?: (block: WorldBlockDefinition) => number,
): void {
  const count = blocks.length;
  for (let i = 0; i < count; i++) {
    const placement = blockInstancePlacementOf(blocks[i]!);
    _position.set(...placement.position);
    if (groundLift) {
      _position.y += groundLift(blocks[i]!);
    }
    _rotation.setFromAxisAngle(_up, placement.yaw);
    _scale.setScalar(placement.scale);
    _matrix.compose(_position, _rotation, _scale);
    mesh.setMatrixAt(i, _matrix);
  }
  mesh.count = count;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

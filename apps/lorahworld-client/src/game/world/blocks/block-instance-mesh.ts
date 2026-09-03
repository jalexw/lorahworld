import { InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import type {
  BlockType,
  WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import { computeBlockInstancePlacement } from "./block-instance-placement";

const _matrix = new Matrix4();
const _position = new Vector3();
const _rotation = new Quaternion();
const _scale = new Vector3();
const _up = new Vector3(0, 1, 0);

/**
 * Write one instance per block into the mesh — placement from
 * `computeBlockInstancePlacement` — set its draw count, and recompute its
 * bounding sphere from the instances actually written.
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
  block_type: BlockType,
  blocks: readonly WorldBlockDefinition[],
): void {
  const count = blocks.length;
  for (let i = 0; i < count; i++) {
    const placement = computeBlockInstancePlacement(
      block_type,
      blocks[i]!.position,
    );
    _position.set(...placement.position);
    _rotation.setFromAxisAngle(_up, placement.yaw);
    _scale.setScalar(placement.scale);
    _matrix.compose(_position, _rotation, _scale);
    mesh.setMatrixAt(i, _matrix);
  }
  mesh.count = count;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

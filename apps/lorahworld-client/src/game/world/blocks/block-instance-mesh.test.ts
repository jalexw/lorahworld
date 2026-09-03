import { describe, expect, it } from "bun:test";
import {
  Frustum,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PerspectiveCamera,
  Vector3,
} from "three";
import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { getBlockShapeGeometry } from "./block-appearance";
import { writeBlockInstances } from "./block-instance-mesh";

function block(x: number, y: number, z: number): WorldBlockDefinition {
  return { type: "block", block_type: "WOOD_LOG", position: [x, y, z] };
}

function createMesh(capacity: number): InstancedMesh {
  return new InstancedMesh(
    getBlockShapeGeometry("cube"),
    new MeshBasicMaterial(),
    capacity,
  );
}

/** Frustum of a camera at `eye` looking toward `target`, as the renderer builds it. */
function frustumLookingAt(eye: Vector3, target: Vector3): Frustum {
  const camera = new PerspectiveCamera(70, 16 / 9, 0.1, 500);
  camera.position.copy(eye);
  camera.lookAt(target);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  return new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    ),
  );
}

describe("writeBlockInstances", () => {
  it("writes one instance per block and sets the draw count", () => {
    const mesh = createMesh(8);
    writeBlockInstances(mesh, "WOOD_LOG", [block(0, 0, 0), block(5, 1, -3)]);
    expect(mesh.count).toBe(2);
    const matrix = new Matrix4();
    const position = new Vector3();
    mesh.getMatrixAt(1, matrix);
    position.setFromMatrixPosition(matrix);
    expect(position.toArray()).toEqual([5.5, 1.5, -2.5]);
    // `needsUpdate` is a write-only setter that bumps the buffer version.
    expect(mesh.instanceMatrix.version).toBeGreaterThan(0);
  });

  it("recomputes the bounding sphere so far-off blocks streamed in later are not culled with the first cluster", () => {
    const mesh = createMesh(8);
    mesh.updateMatrixWorld(true);

    // Looking east from x=30: a tree at the spawn is behind the camera, a
    // tree far out east is dead ahead.
    const east = frustumLookingAt(new Vector3(30, 2, 0), new Vector3(60, 0, 0));

    // First chunk to arrive: only the spawn tree — correctly out of view.
    writeBlockInstances(mesh, "WOOD_LOG", [block(0, 0, 0)]);
    expect(east.intersectsObject(mesh)).toBe(false);

    // A later chunk adds the far tree. With the sphere left as three.js
    // computed it for the first write, the whole mesh — far tree included —
    // would still be culled here; the rewrite must widen it.
    writeBlockInstances(mesh, "WOOD_LOG", [block(0, 0, 0), block(60, 0, 0)]);
    expect(east.intersectsObject(mesh)).toBe(true);

    // Culling still works: from well past both trees, looking further away,
    // the mesh is out of view.
    const away = frustumLookingAt(
      new Vector3(30, 2, 80),
      new Vector3(30, 2, 200),
    );
    expect(away.intersectsObject(mesh)).toBe(false);
  });

  it("shrinks the bounding sphere back when blocks are removed", () => {
    const mesh = createMesh(8);
    mesh.updateMatrixWorld(true);
    writeBlockInstances(mesh, "WOOD_LOG", [block(0, 0, 0), block(60, 0, 0)]);
    writeBlockInstances(mesh, "WOOD_LOG", [block(0, 0, 0)]);
    expect(mesh.boundingSphere).not.toBeNull();
    expect(mesh.boundingSphere!.radius).toBeLessThan(2);
    expect(mesh.boundingSphere!.center.toArray()).toEqual([0.5, 0.5, 0.5]);
  });
});

// region-meshes.ts
//
// One region's meshes (`terrain-regions.ts`): its pieces' ground as one
// geometry drawing one group per material, and the water over its tiles as
// one open-water geometry (the shared water shader, `world/water/`) and one
// sheet of ice. The arrays come merged — from the terrain worker, or built
// inline (`region-geometry-builder.ts`) — with their bounding spheres, so
// wrapping them here copies and walks nothing.

import { BufferAttribute, BufferGeometry, Sphere, Vector3, type Material } from "three";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import { getTerrainMaterial } from "../terrain-materials";
import type { IBoundingSphere } from "./bounding-sphere";
import { buildRegionGeometry, type IRegionGeometry } from "./region-geometry";

export interface IRegionMeshes {
  ground: { buffer: BufferGeometry; materials: Material[] } | null;
  water: BufferGeometry | null;
  ice: BufferGeometry | null;
}

function geometryOf(
  attributes: Record<string, [Float32Array, number]>,
  indices: Uint32Array,
  bounds: IBoundingSphere,
): BufferGeometry {
  const buffer = new BufferGeometry();
  for (const [name, [array, size]] of Object.entries(attributes)) {
    buffer.setAttribute(name, new BufferAttribute(array, size));
  }
  buffer.setIndex(new BufferAttribute(indices, 1));
  buffer.boundingSphere = new Sphere(new Vector3(...bounds.center), bounds.radius);
  return buffer;
}

/** A region's merged geometry as meshes' buffers and materials. */
export function regionMeshesFrom({ ground, water, ice }: IRegionGeometry): IRegionMeshes {
  let groundMeshes: IRegionMeshes["ground"] = null;
  if (ground) {
    const buffer = geometryOf(
      { position: [ground.positions, 3], normal: [ground.normals, 3], uv: [ground.uvs, 2] },
      ground.indices,
      ground.bounds,
    );
    ground.groups.forEach((group, index) => buffer.addGroup(group.start, group.count, index));
    groundMeshes = { buffer, materials: ground.groups.map((g) => getTerrainMaterial(g.material)) };
  }
  return {
    ground: groundMeshes,
    water: water
      ? geometryOf({ position: [water.positions, 3], aDepth: [water.depths, 1] }, water.indices, water.bounds)
      : null,
    ice: ice
      ? geometryOf(
          { position: [ice.positions, 3], normal: [ice.normals, 3], uv: [ice.uvs, 2] },
          ice.indices,
          ice.bounds,
        )
      : null,
  };
}

/** A region's meshes built inline from its definitions (the sprint streaming suite's path). */
export function buildRegionMeshes(pieces: readonly TerrainDefinition[]): IRegionMeshes {
  return regionMeshesFrom(buildRegionGeometry(pieces));
}

/** Release a region's GPU buffers. */
export function disposeRegionMeshes(meshes: IRegionMeshes): void {
  meshes.ground?.buffer.dispose();
  meshes.water?.dispose();
  meshes.ice?.dispose();
}

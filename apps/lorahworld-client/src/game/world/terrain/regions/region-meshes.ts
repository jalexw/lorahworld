// region-meshes.ts
//
// One region's meshes (`terrain-regions.ts`): its pieces' ground as one
// geometry drawing one group per material, and the water over its tiles as
// one open-water geometry (the shared water shader, `world/water/`) and one
// sheet of ice — built by merging each piece's cached geometry.

import { BufferAttribute, BufferGeometry, type Material } from "three";
import {
  isHeightfieldTerrainDefinition,
  type HeightfieldTerrainDefinition,
  type TerrainDefinition,
} from "@lorahworld/common/Terrain";
import { buildWaterGeometry, type IWaterGeometry } from "../../water/water-geometry";
import { getTerrainMaterial } from "../terrain-materials";
import { terrainPieceGeometry, type ITerrainGeometry } from "./piece-geometry";
import {
  mergeTerrainGeometries,
  mergeWaterGeometries,
  type IMergedWaterGeometry,
} from "./merge-geometry";

const waterGeometries = new WeakMap<HeightfieldTerrainDefinition, IWaterGeometry | null>();

/** A tile's water, built once per definition. */
function tileWaterGeometry(terrain: HeightfieldTerrainDefinition): IWaterGeometry | null {
  if (!waterGeometries.has(terrain)) {
    waterGeometries.set(terrain, buildWaterGeometry(terrain));
  }
  return waterGeometries.get(terrain) ?? null;
}

export interface IRegionMeshes {
  ground: { buffer: BufferGeometry; materials: Material[] } | null;
  water: BufferGeometry | null;
  ice: BufferGeometry | null;
}

function groundBuffer(merged: ITerrainGeometry): BufferGeometry {
  const buffer = new BufferGeometry();
  buffer.setAttribute("position", new BufferAttribute(merged.positions, 3));
  buffer.setAttribute("normal", new BufferAttribute(merged.normals, 3));
  buffer.setAttribute("uv", new BufferAttribute(merged.uvs, 2));
  buffer.setIndex(new BufferAttribute(merged.indices, 1));
  merged.groups.forEach((group, index) => buffer.addGroup(group.start, group.count, index));
  buffer.computeBoundingSphere();
  return buffer;
}

function waterBuffer(merged: IMergedWaterGeometry, frozen: boolean): BufferGeometry {
  const buffer = new BufferGeometry();
  buffer.setAttribute("position", new BufferAttribute(merged.positions, 3));
  buffer.setIndex(new BufferAttribute(merged.indices, 1));
  if (frozen) {
    // A flat sheet facing up
    const normals = new Float32Array(merged.positions.length);
    for (let v = 1; v < normals.length; v += 3) {
      normals[v] = 1;
    }
    buffer.setAttribute("normal", new BufferAttribute(normals, 3));
    buffer.setAttribute("uv", new BufferAttribute(merged.uvs, 2));
  } else {
    buffer.setAttribute("aDepth", new BufferAttribute(merged.depths, 1));
  }
  buffer.computeBoundingSphere();
  return buffer;
}

export function buildRegionMeshes(pieces: readonly TerrainDefinition[]): IRegionMeshes {
  const parts: ITerrainGeometry[] = [];
  const waters: IWaterGeometry[] = [];
  for (const piece of pieces) {
    const geometry = terrainPieceGeometry(piece);
    if (geometry) {
      parts.push(geometry);
    }
    if (isHeightfieldTerrainDefinition(piece) && piece.water) {
      const water = tileWaterGeometry(piece);
      if (water) {
        waters.push(water);
      }
    }
  }
  const ground = mergeTerrainGeometries(parts);
  const { open, ice } = mergeWaterGeometries(waters);
  return {
    ground: ground
      ? { buffer: groundBuffer(ground), materials: ground.groups.map((g) => getTerrainMaterial(g.material)) }
      : null,
    water: open ? waterBuffer(open, false) : null,
    ice: ice ? waterBuffer(ice, true) : null,
  };
}

/** Release a region's GPU buffers. */
export function disposeRegionMeshes(meshes: IRegionMeshes): void {
  meshes.ground?.buffer.dispose();
  meshes.water?.dispose();
  meshes.ice?.dispose();
}

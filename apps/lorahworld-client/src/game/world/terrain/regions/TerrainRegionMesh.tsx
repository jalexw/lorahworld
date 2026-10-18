"use client";

// TerrainRegionMesh.tsx
//
// One region of terrain (`terrain-regions.ts`): its pieces' ground as one
// mesh drawing one group per material, and the water over its tiles as one
// open-water mesh (the shared water shader, `world/water/`) and one sheet
// of ice. Rebuilt only when the region's pieces change — a chunk streaming
// in or being evicted — by merging each piece's cached geometry.

import { memo, useEffect, useMemo, type ReactElement } from "react";
import { BufferAttribute, BufferGeometry, type Material } from "three";
import {
  isHeightfieldTerrainDefinition,
  type HeightfieldTerrainDefinition,
  type TerrainDefinition,
} from "@lorahworld/common/Terrain";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { buildWaterGeometry, type IWaterGeometry } from "../../water/water-geometry";
import { getWaterMaterial } from "../../water/water-material";
import { getIceSheetMaterial, getTerrainMaterial } from "../terrain-materials";
import { terrainPieceGeometry, type ITerrainGeometry } from "./piece-geometry";
import {
  mergeTerrainGeometries,
  mergeWaterGeometries,
  type IMergedWaterGeometry,
} from "./merge-geometry";
import { sameTerrainPieces } from "./terrain-regions";

/** Water draws after the opaque world, and nearer surfaces over farther ones. */
const WATER_RENDER_ORDER = 1 as const satisfies number;

const waterGeometries = new WeakMap<HeightfieldTerrainDefinition, IWaterGeometry | null>();

/** A tile's water, built once per definition. */
function tileWaterGeometry(terrain: HeightfieldTerrainDefinition): IWaterGeometry | null {
  if (!waterGeometries.has(terrain)) {
    waterGeometries.set(terrain, buildWaterGeometry(terrain));
  }
  return waterGeometries.get(terrain) ?? null;
}

interface IRegionMeshes {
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

function buildRegionMeshes(pieces: readonly TerrainDefinition[]): IRegionMeshes {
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

function TerrainRegionMesh({ pieces }: { pieces: readonly TerrainDefinition[] }): ReactElement {
  const meshes = useMemo(
    (): IRegionMeshes => measurePerf("terrain.mergeRegion", () => buildRegionMeshes(pieces)),
    [pieces],
  );
  useEffect(
    () => (): void => {
      meshes.ground?.buffer.dispose();
      meshes.water?.dispose();
      meshes.ice?.dispose();
    },
    [meshes],
  );
  return (
    <>
      {meshes.ground && (
        <mesh geometry={meshes.ground.buffer} material={meshes.ground.materials} receiveShadow />
      )}
      {meshes.water && (
        <mesh geometry={meshes.water} material={getWaterMaterial()} renderOrder={WATER_RENDER_ORDER} />
      )}
      {meshes.ice && <mesh geometry={meshes.ice} material={getIceSheetMaterial()} receiveShadow />}
    </>
  );
}

// A region re-renders only when its pieces change (the terrain store hands
// out a new list per region on every streaming commit)
export default memo(TerrainRegionMesh, (prev, next) => sameTerrainPieces(prev.pieces, next.pieces));

"use client";

// TerrainRegionMesh.tsx
//
// One region of terrain (`terrain-regions.ts`): its pieces' ground as one
// mesh drawing one group per material, and the water over its tiles as one
// open-water mesh (the shared water shader, `world/water/`) and one sheet
// of ice. Rebuilt only when the region's pieces change — a chunk streaming
// in or being evicted — by merging each piece's cached geometry, and not in
// the commit that changed them: the region asks the rebuild queue
// (`region-rebuild-queue.ts`) and keeps drawing its last meshes until its
// turn comes, a few frames later at most, nearest regions first.

import { memo, useEffect, useRef, useState, type ReactElement } from "react";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { getWaterMaterial } from "../../water/water-material";
import { getIceSheetMaterial } from "../terrain-materials";
import { buildRegionMeshes, disposeRegionMeshes, type IRegionMeshes } from "./region-meshes";
import { terrainRegionRebuilds } from "./region-rebuild-queue";
import { sameTerrainPieces, terrainRegionCenter, type TerrainRegionKey } from "./terrain-regions";

/** Water draws after the opaque world, and nearer surfaces over farther ones. */
const WATER_RENDER_ORDER = 1 as const satisfies number;

interface ITerrainRegionMeshProps {
  regionKey: TerrainRegionKey;
  pieces: readonly TerrainDefinition[];
}

function TerrainRegionMesh({ regionKey, pieces }: ITerrainRegionMeshProps): ReactElement | null {
  const [meshes, setMeshes] = useState<IRegionMeshes | null>(null);
  const piecesRef = useRef<readonly TerrainDefinition[]>(pieces);
  piecesRef.current = pieces;
  const builtRef = useRef<readonly TerrainDefinition[] | null>(null);
  useEffect(() => {
    if (builtRef.current && sameTerrainPieces(builtRef.current, pieces)) {
      return;
    }
    return terrainRegionRebuilds.request(regionKey, {
      center: terrainRegionCenter(regionKey, DefaultChunkSize),
      rebuild: (): void => {
        const current = piecesRef.current;
        builtRef.current = current;
        setMeshes(measurePerf("terrain.mergeRegion", () => buildRegionMeshes(current)));
      },
    });
  }, [regionKey, pieces]);
  useEffect(() => (meshes ? (): void => disposeRegionMeshes(meshes) : undefined), [meshes]);
  if (!meshes) {
    return null;
  }
  return (
    <>
      {/* The ground throws shadows too (when they are on): hills and cliffs
          darken the valleys below them when the sun is low */}
      {meshes.ground && (
        <mesh
          geometry={meshes.ground.buffer}
          material={meshes.ground.materials}
          castShadow
          receiveShadow
        />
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
export default memo(
  TerrainRegionMesh,
  (prev, next) => prev.regionKey === next.regionKey && sameTerrainPieces(prev.pieces, next.pieces),
);

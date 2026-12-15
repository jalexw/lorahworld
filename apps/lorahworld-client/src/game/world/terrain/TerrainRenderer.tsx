"use client";

import useTerrainStore from "@/game/stores/useTerrainStore";
import useShouldRenderGridLinesStore from "@/stores/useShouldRenderGridLinesStore";
import type { FlatTerrainDefinition, TerrainDefinition } from "@lorahworld/common/Terrain";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import { Grid } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { memo, useMemo, type ReactElement } from "react";
import TerrainRegionMesh from "./regions/TerrainRegionMesh";
import { groupTerrainByRegion } from "./regions/terrain-regions";
import { useGameLoadingStateRef } from "@/hooks/useGameLoadingState";
import {
  REGION_REBUILD_BUDGET_MS,
  REGION_REBUILD_LOADING_BUDGET_MS,
  terrainRegionRebuilds,
} from "./regions/region-rebuild-queue";

/** The debug grid over a flat tile, one line per block. */
const FlatTileGridLines = memo(function FlatTileGridLines({
  terrain,
}: {
  terrain: FlatTerrainDefinition;
}): ReactElement {
  const [originX, originY, originZ] = terrain.origin;
  return (
    <Grid
      cellSize={1.0}
      args={[terrain.width, terrain.length]}
      position={[originX + terrain.width / 2, originY + 0.01, originZ + terrain.length / 2]}
    />
  );
});

/**
 * The loaded terrain, drawn region by region (`regions/`): each region's
 * pieces merged into one mesh, so streaming a chunk in rebuilds its region
 * and leaves the rest alone — a few regions a frame, nearest the camera
 * first, from the rebuild queue this frame loop works through — more of
 * them a frame while the loading screen still covers the view.
 */
function TerrainRenderer(): ReactElement {
  const terrain_map = useTerrainStore((store) => store.terrain_map);
  // Read each frame rather than subscribed: re-rendering every region as the
  // loading screen lifts would cost a frame of the arrival
  const loadingRef = useGameLoadingStateRef();
  useFrame(({ camera }): void => {
    terrainRegionRebuilds.process(
      camera.position.x,
      camera.position.z,
      loadingRef.current.worldView ? REGION_REBUILD_BUDGET_MS : REGION_REBUILD_LOADING_BUDGET_MS,
    );
  });
  const { grid } = useShouldRenderGridLinesStore();
  const terrains: readonly TerrainDefinition[] = useMemo(() => Object.values(terrain_map), [terrain_map]);
  const regions = useMemo(() => groupTerrainByRegion(terrains, DefaultChunkSize), [terrains]);
  return (
    <>
      {[...regions].map(([key, pieces]) => (
        <TerrainRegionMesh key={key} regionKey={key} pieces={pieces} />
      ))}
      {grid &&
        terrains.map((terrain) =>
          terrain.geometry_type === "flat" ? <FlatTileGridLines terrain={terrain} key={terrain.id} /> : null,
        )}
    </>
  );
}

export { TerrainRenderer, TerrainRenderer as default };

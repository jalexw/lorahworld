"use client";

import useTerrainStore from "@/game/stores/useTerrainStore";
import useShouldRenderGridLinesStore from "@/stores/useShouldRenderGridLinesStore";
import {
  isSurfaceTerrainDefinition,
  type CliffTerrainDefinition,
  type SurfaceTerrainDefinition,
  type TerrainDefinition,
} from "@lorahworld/common/Terrain";
import {
  cliffFaceCorners,
  terrainSurfaceCornerHeights,
} from "@lorahworld/common/TerrainGeometry";
import { Grid } from "@react-three/drei";
import { memo, ReactElement } from "react";
import TerrainQuadMesh from "./TerrainQuadMesh";
import { CLIFF_FACE_COLOR, TERRAIN_TYPE_COLORS } from "./terrain-colors";

function TerrainSurfaceTile({
  terrain,
}: {
  terrain: SurfaceTerrainDefinition;
}): ReactElement {
  const { grid } = useShouldRenderGridLinesStore();

  const [originX, , originZ] = terrain.origin;
  const { north_west, north_east, south_west, south_east } =
    terrainSurfaceCornerHeights(terrain);
  const corners = [
    [originX, north_west, originZ],
    [originX, south_west, originZ + terrain.length],
    [originX + terrain.width, north_east, originZ],
    [originX + terrain.width, south_east, originZ + terrain.length],
  ] as const satisfies TerrainQuadCorners;

  const showGrid = grid && terrain.geometry_type === "flat";

  return (
    <>
      <TerrainQuadMesh
        corners={corners}
        color={TERRAIN_TYPE_COLORS[terrain.terrain_type]}
      />
      {showGrid && (
        <Grid
          cellSize={1.0}
          args={[terrain.width, terrain.length]}
          position={[
            originX + terrain.width / 2,
            terrain.origin[1] + 0.01,
            originZ + terrain.length / 2,
          ]}
        />
      )}
    </>
  );
}

type TerrainQuadCorners = Parameters<typeof TerrainQuadMesh>[0]["corners"];

function TerrainCliffFace({
  terrain,
}: {
  terrain: CliffTerrainDefinition;
}): ReactElement {
  const { bottom_start, bottom_end, top_start, top_end } =
    cliffFaceCorners(terrain);
  const corners = [
    bottom_start,
    bottom_end,
    top_start,
    top_end,
  ] as const satisfies TerrainQuadCorners;
  return (
    <TerrainQuadMesh corners={corners} color={CLIFF_FACE_COLOR} doubleSided />
  );
}

// Terrain definitions are immutable and keep their identity in the terrain
// store, so already-rendered pieces can skip re-rendering when new chunks
// stream in mid-walk.
const TerrainPiece = memo(function TerrainPiece({
  terrain,
}: {
  terrain: TerrainDefinition;
}): ReactElement {
  if (isSurfaceTerrainDefinition(terrain)) {
    return <TerrainSurfaceTile terrain={terrain} />;
  }
  return <TerrainCliffFace terrain={terrain} />;
});

function TerrainRenderer(): ReactElement {
  const { terrain_map } = useTerrainStore();
  const terrains: readonly TerrainDefinition[] = Object.values(terrain_map);
  return (
    <>
      {terrains.map((terrain) => (
        <TerrainPiece terrain={terrain} key={terrain.id} />
      ))}
    </>
  );
}

export { TerrainRenderer, TerrainRenderer as default };

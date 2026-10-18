"use client";

import useTerrainStore from "@/game/stores/useTerrainStore";
import useShouldRenderGridLinesStore from "@/stores/useShouldRenderGridLinesStore";
import {
  isSurfaceTerrainDefinition,
  type CliffTerrainDefinition,
  type FlatTerrainDefinition,
  type RampTerrainDefinition,
  type TerrainDefinition,
} from "@lorahworld/common/Terrain";
import {
  cliffFaceCorners,
  terrainSurfaceCornerHeights,
} from "@lorahworld/common/TerrainGeometry";
import { Grid } from "@react-three/drei";
import { memo, ReactElement } from "react";
import TerrainQuadMesh, {
  type TerrainQuadCorners,
  type TerrainQuadUvs,
} from "./TerrainQuadMesh";
import { CLIFF_FACE_TINT, TERRAIN_SURFACE_TINT } from "./terrain-colors";
import { getTerrainTexture } from "../textures/texture-factory";
import { TERRAIN_TEXTURE_WORLD_SPAN } from "../textures/pixel-textures";
import HeightfieldTerrainMesh from "./heightfield/HeightfieldTerrainMesh";

/**
 * Terrain textures are mapped in *world* space — one texture repeat every
 * TERRAIN_TEXTURE_WORLD_SPAN units, anchored to the world origin — so the
 * pattern runs seamlessly across tile borders and never stretches with a
 * tile's size. Surfaces are projected from above (u = x, v = z); ramps get
 * a slight foreshortening, which is invisible at their pitch.
 */
function surfaceUvs(terrain: FlatTerrainDefinition | RampTerrainDefinition): TerrainQuadUvs {
  const [ox, , oz] = terrain.origin;
  const s = TERRAIN_TEXTURE_WORLD_SPAN;
  return [
    [ox / s, oz / s],
    [ox / s, (oz + terrain.length) / s],
    [(ox + terrain.width) / s, oz / s],
    [(ox + terrain.width) / s, (oz + terrain.length) / s],
  ];
}

/**
 * Cliff faces are projected from the side: u runs along the face (by the
 * world position along its axis, so adjoining faces continue each other's
 * pattern), v is the world height.
 */
function cliffUvs(terrain: CliffTerrainDefinition): TerrainQuadUvs {
  const { bottom_start, bottom_end, top_start, top_end } =
    cliffFaceCorners(terrain);
  const s = TERRAIN_TEXTURE_WORLD_SPAN;
  const along = (corner: [number, number, number]): number =>
    (corner[0] + corner[2]) / s;
  return [
    [along(bottom_start), bottom_start[1] / s],
    [along(bottom_end), bottom_end[1] / s],
    [along(top_start), top_start[1] / s],
    [along(top_end), top_end[1] / s],
  ];
}

function TerrainSurfaceTile({
  terrain,
}: {
  terrain: FlatTerrainDefinition | RampTerrainDefinition;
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
        uvs={surfaceUvs(terrain)}
        map={getTerrainTexture(terrain.terrain_type)}
        color={TERRAIN_SURFACE_TINT}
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
  // Each face is textured as the geological layer it is (dirt band, sand,
  // stone) and darkened against the sunlit surfaces for depth contrast.
  return (
    <TerrainQuadMesh
      corners={corners}
      uvs={cliffUvs(terrain)}
      map={getTerrainTexture(terrain.terrain_type)}
      color={CLIFF_FACE_TINT}
      doubleSided
    />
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
  if (terrain.geometry_type === "heightfield") {
    return <HeightfieldTerrainMesh terrain={terrain} />;
  }
  if (isSurfaceTerrainDefinition(terrain)) {
    return <TerrainSurfaceTile terrain={terrain} />;
  }
  return <TerrainCliffFace terrain={terrain} />;
});

function TerrainRenderer(): ReactElement {
  const terrain_map = useTerrainStore((store) => store.terrain_map);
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

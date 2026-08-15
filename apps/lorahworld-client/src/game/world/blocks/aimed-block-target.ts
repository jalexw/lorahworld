"use client";

import {
  BLOCK_INTERACTION_REACH,
  raycastWorldTarget,
  type TWorldTargetRaycastHit,
} from "@lorahworld/common/Blocks";
import {
  createTerrainHeightSampler,
  type TGroundHeightSampler,
} from "@lorahworld/common/TerrainGeometry";
import { aimDirection, getSpellCastHeight } from "@lorahworld/common/Combat";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import useTerrainStore from "@/stores/useTerrainStore";
import { isBlockAtCell } from "@/stores/useBlocksStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";

// The terrain-only ground sampler is rebuilt lazily whenever the terrain map
// object changes identity (the store replaces it on every save). Blocks are
// deliberately NOT part of this sampler: the raycast tests block cells
// discretely, and folding block column tops into the "terrain" would make
// the space beneath tree canopies read as solid ground.
let cachedSampler: TGroundHeightSampler | null = null;
let cachedTerrainMapRef: object | null = null;

function terrainOnlySampler(): TGroundHeightSampler {
  const terrain_map = useTerrainStore.getState().terrain_map;
  if (!cachedSampler || cachedTerrainMapRef !== terrain_map) {
    cachedSampler = createTerrainHeightSampler(
      Object.values(terrain_map),
      DefaultChunkSize,
    );
    cachedTerrainMapRef = terrain_map;
  }
  return cachedSampler;
}

/**
 * What the local player's crosshair is aimed at, within block interaction
 * reach: an existing block (break target, with the adjacent empty cell as
 * the place target) or the terrain surface (whose containing cell is the
 * place target). Null when aiming at open sky, or before the local player
 * has a position.
 *
 * The ray is the aim ray the crosshair marks: it starts at the player's
 * cast height and follows the camera's yaw/pitch, so what you hit is what
 * the crosshair covers — in both camera modes.
 */
export function computeAimedWorldTarget(
  uid: string,
): TWorldTargetRaycastHit | null {
  const movement = usePlayerMovementsStore.getState().player_positions[uid];
  if (!movement) {
    return null;
  }
  const [px, py, pz] = movement.position;
  const { yaw, pitchByMode } = useCameraOrientationStore.getState();
  const mode = useCameraViewModeStore.getState().mode;
  const direction = aimDirection(yaw, pitchByMode[mode]);
  // The ray leaves the player at their character's own cast height (the
  // selected character is what the server resolved this player's appearance
  // from), matching the third-person camera's aim ray.
  const appearance =
    useSelectedCharacterStore.getState().character?.appearance;
  return raycastWorldTarget({
    origin: [px, py + getSpellCastHeight(appearance), pz],
    direction,
    max_distance: BLOCK_INTERACTION_REACH,
    isBlockAt: isBlockAtCell,
    sampleTerrainHeight: terrainOnlySampler(),
  });
}

export default computeAimedWorldTarget;

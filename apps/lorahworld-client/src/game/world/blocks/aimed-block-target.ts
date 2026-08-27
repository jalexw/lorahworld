"use client";

import {
  BLOCK_INTERACTION_REACH,
  isBlockCellWithinInteractionReach,
  raycastWorldTarget,
  type TWorldTargetRaycastHit,
} from "@lorahworld/common/Blocks";
import {
  createTerrainHeightSampler,
  type TGroundHeightSampler,
} from "@lorahworld/common/TerrainGeometry";
import { getSpellCastHeight } from "@lorahworld/common/Combat";
import { getCharacterHeightScale } from "@lorahworld/common/player";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import calculateCameraPosition from "@/lib/CameraPosition";
import { defaultCameraSettings } from "@/lib/CameraSettings";
import Position from "@/lib/Position";
import useTerrainStore from "@/stores/useTerrainStore";
import { isBlockAtCell } from "@/stores/useBlocksStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useCameraSettingsStore from "@/stores/useCameraSettingsStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useLocalPlayerCrouchStore from "@/stores/useLocalPlayerCrouchStore";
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
 * place target). Null when aiming at open sky, at ground beyond building
 * reach, or before the local player has a position.
 *
 * The ray is the camera's own sight line — from the camera through the
 * centre of the screen, where the HUD draws the crosshair — so the cell this
 * marks is exactly the cell the crosshair covers, in both camera modes. The
 * character-anchored aim ray spells fly along won't do here: the
 * over-the-shoulder third-person camera hangs beside it, and at block reach
 * the two disagree by about a cell — the highlight would sit visibly off the
 * crosshair. The march starts beside the character (their cast origin
 * projected onto the sight line) rather than at the camera itself, so cells
 * behind the player's back — between the camera and the character — are
 * never targeted even when the camera is buried in them. Hits are clamped by
 * the server's own reach rule, so a marked cell is one the server accepts.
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
  const appearance =
    useSelectedCharacterStore.getState().character?.appearance;

  // Place the camera exactly the way the render camera is placed this
  // frame: same view mode, same tuned distance/height/shoulder offset, same
  // crouch drop and character height scale.
  const { distance, height, shoulderOffset } =
    useCameraSettingsStore.getState();
  const { position: camera, lookTarget } = calculateCameraPosition(
    new Position(px, py, pz),
    { yaw, pitch: pitchByMode[mode] },
    { ...defaultCameraSettings, mode, distance, height, shoulderOffset },
    useLocalPlayerCrouchStore.getState().crouching ? 1 : 0,
    getCharacterHeightScale(appearance),
  );

  // The sight line: from the camera through the crosshair at screen centre.
  const sightLength: number = Math.hypot(
    lookTarget.x - camera.x,
    lookTarget.y - camera.y,
    lookTarget.z - camera.z,
  );
  const sx: number = (lookTarget.x - camera.x) / sightLength;
  const sy: number = (lookTarget.y - camera.y) / sightLength;
  const sz: number = (lookTarget.z - camera.z) / sightLength;

  // March from the point on the sight line beside the character — their
  // cast origin projected onto it — so only cells in front of the player
  // are targetable.
  const castOriginY: number = py + getSpellCastHeight(appearance);
  const along: number =
    (px - camera.x) * sx + (castOriginY - camera.y) * sy + (pz - camera.z) * sz;
  const origin: [number, number, number] = [
    camera.x + sx * along,
    camera.y + sy * along,
    camera.z + sz * along,
  ];

  // Everything within reach of the player lies within this far along the
  // ray from its origin; the reach clamp below trims the corners.
  const originDistanceFromPlayer: number = Math.hypot(
    origin[0] - px,
    origin[1] - py,
    origin[2] - pz,
  );
  const hit = raycastWorldTarget({
    origin,
    direction: [sx, sy, sz],
    max_distance: BLOCK_INTERACTION_REACH + originDistanceFromPlayer,
    isBlockAt: isBlockAtCell,
    sampleTerrainHeight: terrainOnlySampler(),
  });
  if (!hit) {
    return null;
  }

  // Mirror the server's reach rule (measured from the player, not along the
  // ray) so the preview never marks a cell the server would refuse.
  if (hit.kind === "block") {
    if (!isBlockCellWithinInteractionReach(movement.position, hit.cell)) {
      return null;
    }
    if (
      hit.place_cell &&
      !isBlockCellWithinInteractionReach(movement.position, hit.place_cell)
    ) {
      return { ...hit, place_cell: null };
    }
    return hit;
  }
  return isBlockCellWithinInteractionReach(movement.position, hit.place_cell)
    ? hit
    : null;
}

export default computeAimedWorldTarget;

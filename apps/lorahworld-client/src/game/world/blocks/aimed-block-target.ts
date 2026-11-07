"use client";

import {
  BLOCK_INTERACTION_REACH,
  isBlockCellWithinInteractionReach,
  raycastWorldTarget,
  type TWorldTargetRaycastHit,
} from "@lorahworld/common/Blocks";
import { getSpellCastHeight } from "@lorahworld/common/Combat";
import calculateCameraPosition, {
  getCharacterCameraMetrics,
} from "@/lib/CameraPosition";
import { clearCameraPlacement, getCameraBoomAnchor } from "@/lib/CameraClearance";
import { defaultCameraSettings } from "@/lib/CameraSettings";
import Position from "@/lib/Position";
import { isBlockAtCell } from "@/stores/useBlocksStore";
import terrainOnlySampler from "@/game/world/terrain/terrain-only-sampler";
import getCameraCollisionWorld from "@/game/world/camera-collision-world";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useCameraSettingsStore from "@/stores/useCameraSettingsStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useLocalPlayerCrouchStore from "@/stores/useLocalPlayerCrouchStore";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";

/**
 * The crosshair's sight line for the local player, placed exactly as the
 * render camera is this frame (see {@link computeAimedWorldTarget}): from
 * beside the character (their cast origin projected onto the line) along
 * the camera's view through the screen's centre. Null before the player
 * has a position. Shared by everything aimed with the crosshair — blocks,
 * the ground, the NPCs a player talks to (`game/npcs/`).
 */
export interface IAimSight {
  /** The player's feet. */
  readonly player: readonly [number, number, number];
  /** Where the sight line starts: beside the character. */
  readonly origin: [number, number, number];
  /** Its direction (unit length). */
  readonly direction: [number, number, number];
  /** How far its start lies from the player's feet. */
  readonly origin_distance_from_player: number;
}

export function computeAimSight(uid: string): IAimSight | null {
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
  // crouch drop and character height scale — and pulled in clear of the
  // walls the same way.
  const { distance, height, shoulderOffset } =
    useCameraSettingsStore.getState();
  const crouchFraction: number = useLocalPlayerCrouchStore.getState().crouching
    ? 1
    : 0;
  const metrics = getCharacterCameraMetrics(appearance);
  const playerPosition = new Position(px, py, pz);
  const placement = calculateCameraPosition(
    playerPosition,
    { yaw, pitch: pitchByMode[mode] },
    { ...defaultCameraSettings, mode, distance, height, shoulderOffset },
    crouchFraction,
    metrics,
  );
  const {
    placement: { position: camera, lookTarget },
  } = clearCameraPlacement({
    placement,
    anchor: getCameraBoomAnchor(playerPosition, crouchFraction, metrics),
    mode,
    world: getCameraCollisionWorld(),
    pivotRise: metrics.boomPivotRise,
  });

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
  return {
    player: [px, py, pz],
    origin,
    direction: [sx, sy, sz],
    origin_distance_from_player: Math.hypot(origin[0] - px, origin[1] - py, origin[2] - pz),
  };
}

/**
 * The first block or patch of ground along a sight line, within `reach` of
 * the player (unclamped by the server's reach rule — what the line is
 * stopped by).
 */
export function raycastAimSight(
  sight: IAimSight,
  reach: number,
): TWorldTargetRaycastHit | null {
  // Everything within reach of the player lies within this far along the
  // ray from its origin; the reach clamp trims the corners.
  return raycastWorldTarget({
    origin: sight.origin,
    direction: sight.direction,
    max_distance: reach + sight.origin_distance_from_player,
    isBlockAt: isBlockAtCell,
    sampleTerrainHeight: terrainOnlySampler(),
  });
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
 * the server's own reach rule, so a marked cell is one the server accepts —
 * an arm's reach, or the longer one a map editor is given.
 */
export function computeAimedWorldTarget(
  uid: string,
  reach: number = BLOCK_INTERACTION_REACH,
): TWorldTargetRaycastHit | null {
  const sight: IAimSight | null = computeAimSight(uid);
  if (!sight) {
    return null;
  }
  const hit = raycastAimSight(sight, reach);
  if (!hit) {
    return null;
  }

  // Mirror the server's reach rule (measured from the player, not along the
  // ray) so the preview never marks a cell the server would refuse.
  const player = sight.player;
  if (hit.kind === "block") {
    if (!isBlockCellWithinInteractionReach(player, hit.cell, reach)) {
      return null;
    }
    if (
      hit.place_cell &&
      !isBlockCellWithinInteractionReach(player, hit.place_cell, reach)
    ) {
      return { ...hit, place_cell: null };
    }
    return hit;
  }
  return isBlockCellWithinInteractionReach(player, hit.place_cell, reach)
    ? hit
    : null;
}

export default computeAimedWorldTarget;

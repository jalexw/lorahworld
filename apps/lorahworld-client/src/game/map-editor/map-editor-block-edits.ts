"use client";

// map-editor-block-edits.ts
//
// The map editor's block hands: a right click places the palette's block
// in the aimed cell, a left click breaks the aimed block — both shown at
// once (optimistically, like the hotbar's placements) and confirmed by the
// server's blockPlaced / blockBroken. Nothing is carried or dropped and no
// cracks are drawn: the server breaks a map editor's block outright (see
// the common package's `simulation/map-editor/`). The world's unbreakable
// blocks are skipped here as the server would skip them.

import {
  createWorldBlock,
  isBlockTypeUnbreakable,
  type BlockType,
} from "@lorahworld/common/Blocks";
import { isMapEditorPlaceableBlockType } from "@lorahworld/common/MapEditor";
import type GameServerConnection from "@/lib/GameServerConnection";
import useBlocksStore, { getBlockAtCell, isPendingBlockEditAtCell } from "@/stores/useBlocksStore";
import useInventoryStore from "@/stores/useInventoryStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import placementFacingForCameraYaw from "@/game/world/blocks/placement-facing";
import {
  resolvePortalPlacementDestination,
  type TNotify,
} from "@/game/world/blocks/portal-placement";
import { aimMapEditor } from "./map-editor-aim";

export interface IMapEditorEditOpts {
  uid: string;
  connection: GameServerConnection;
  notify: TNotify;
}

/** Place a palette block in the aimed cell; whether a placement was sent. */
export function placePaletteBlock(opts: IMapEditorEditOpts, block_type: BlockType): boolean {
  const { uid, connection } = opts;
  const cell = aimMapEditor(uid)?.place_cell ?? null;
  if (!cell || !isMapEditorPlaceableBlockType(block_type) || isPendingBlockEditAtCell(...cell)) {
    return false;
  }
  let portal_destination: string | undefined;
  if (block_type === "PORTAL") {
    const destination = resolvePortalPlacementDestination(uid, opts.notify);
    if (!destination) {
      return false;
    }
    portal_destination = destination;
  }
  const facing = placementFacingForCameraYaw(block_type, useCameraOrientationStore.getState().yaw);
  useBlocksStore.getState().optimisticPlaceBlock(
    createWorldBlock(block_type, cell, {
      ...(portal_destination !== undefined ? { portal_destination } : {}),
      ...(facing !== undefined ? { facing } : {}),
    }),
  );
  connection.placeBlock({
    type: "placeBlock",
    uid,
    position: cell,
    block_type,
    // Ignored for a map editor (nothing comes out of their pockets)
    inventory_slot: useInventoryStore.getState().selectedSlotIndex,
    ...(portal_destination !== undefined ? { portal_destination } : {}),
    ...(facing !== undefined ? { facing } : {}),
    timestamp: Date.now(),
  });
  return true;
}

/** Break the aimed block outright; whether a break was sent. */
export function breakAimedBlock(opts: IMapEditorEditOpts): boolean {
  const { uid, connection } = opts;
  const target = aimMapEditor(uid);
  if (target?.kind !== "block") {
    return false;
  }
  const block = getBlockAtCell(...target.cell);
  if (!block || isBlockTypeUnbreakable(block.block_type) || isPendingBlockEditAtCell(...target.cell)) {
    return false;
  }
  useBlocksStore.getState().optimisticBreakBlock(target.cell);
  connection.startBreakingBlock({
    type: "startBreakingBlock",
    uid,
    position: target.cell,
    inventory_slot: useInventoryStore.getState().selectedSlotIndex,
    timestamp: Date.now(),
  });
  return true;
}

/** The palette block the crosshair is on (a middle click picks it), if any. */
export function aimedBlockType(uid: string): BlockType | null {
  const target = aimMapEditor(uid);
  if (target?.kind !== "block") {
    return null;
  }
  const block_type = getBlockAtCell(...target.cell)?.block_type ?? null;
  return block_type !== null && isMapEditorPlaceableBlockType(block_type) ? block_type : null;
}

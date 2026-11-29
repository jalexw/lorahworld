// bed-right-click.ts
//
// What a right click does to a bed (see @lorahworld/common/Blocks'
// bed-block-types.ts) under the crosshair: it asks the server to make the
// bed the player's spawn point in this world (`sleepInBed`), whatever is held —
// like a chest opening. The aim is already clamped to the block reach (see
// aimed-block-target.ts). Pure, from the aim and the blocks.

import {
  getBlockTypeDefinition,
  isBedBlockType,
  type BlockCellPosition,
  type TWorldTargetRaycastHit,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";

/** The bed a right click on this aim makes the spawn point, or null. */
export function resolveBedRightClick(
  target: TWorldTargetRaycastHit | null,
  blockAt: (x: number, y: number, z: number) => WorldBlockDefinition | undefined,
): { cell: BlockCellPosition } | null {
  if (target?.kind !== "block") {
    return null;
  }
  const block = blockAt(...target.cell);
  if (!block || !isBedBlockType(block.block_type)) {
    return null;
  }
  return { cell: [target.cell[0], target.cell[1], target.cell[2]] };
}

export interface IBedTargetHint {
  /** "Bed", or "Your bed". */
  title: string;
  /** "Right click to set your spawn point". */
  action: string;
}

function sameCell(a: BlockCellPosition, b: BlockCellPosition): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

/**
 * What the HUD says under the crosshair about an aimed bed, or null: the
 * player's own (their spawn point here) says so.
 */
export function describeBedTarget(
  block: WorldBlockDefinition | undefined,
  spawn_point: BlockCellPosition | null,
  touch: boolean,
): IBedTargetHint | null {
  if (!block || !isBedBlockType(block.block_type)) {
    return null;
  }
  if (spawn_point && sameCell(spawn_point, block.position)) {
    return { title: "Your bed", action: "Your spawn point in this world" };
  }
  return {
    title: getBlockTypeDefinition(block.block_type).display_name,
    action: touch ? "Tap Use to set your spawn point" : "Right click to set your spawn point",
  };
}

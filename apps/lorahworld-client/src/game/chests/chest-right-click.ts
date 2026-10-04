// chest-right-click.ts
//
// What a right click does to a chest (any container block, see
// @lorahworld/common/Blocks' `container_capacity`) under the crosshair: it
// opens the chest dialog, whatever is held — ahead of placing a held block
// or using a held item, the way a ripe crop is harvested whatever is held.
// The aim is already clamped to the server's block reach (see
// aimed-block-target.ts), so a chest it finds is one the server lets the
// player reach into. Pure, from the aim and the blocks.

import {
  getBlockTypeDefinition,
  isContainerBlockType,
  type BlockCellPosition,
  type TWorldTargetRaycastHit,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";

/** The chest a right click on this aim opens, or null for anything else. */
export function resolveChestRightClick(
  target: TWorldTargetRaycastHit | null,
  blockAt: (x: number, y: number, z: number) => WorldBlockDefinition | undefined,
): { cell: BlockCellPosition; block: WorldBlockDefinition } | null {
  if (target?.kind !== "block") {
    return null;
  }
  const block = blockAt(...target.cell);
  if (!block || !isContainerBlockType(block.block_type)) {
    return null;
  }
  return { cell: [target.cell[0], target.cell[1], target.cell[2]], block };
}

export interface IChestTargetHint {
  /** "Chest". */
  title: string;
  /** "Right click to open". */
  action: string;
}

/** What the HUD says under the crosshair about an aimed chest, or null. */
export function describeChestTarget(
  block: WorldBlockDefinition | undefined,
): IChestTargetHint | null {
  if (!block || !isContainerBlockType(block.block_type)) {
    return null;
  }
  return {
    title: getBlockTypeDefinition(block.block_type).display_name,
    action: "Right click to open",
  };
}

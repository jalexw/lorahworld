// station-right-click.ts
//
// What a right click does to a crafting station (a workbench, a campfire,
// an alchemy table — see @lorahworld/common/Crafting) under the crosshair:
// it opens the crafting dialog at that station, whatever is held — like a
// chest. The aim is already clamped to the block reach (see
// aimed-block-target.ts), and the crafting reach is the shorter of the
// two, so the dialog says when the player must step closer. Pure, from the
// aim and the blocks.

import {
  getBlockTypeDefinition,
  type BlockCellPosition,
  type TWorldTargetRaycastHit,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import {
  findCraftingStationForBlockType,
  type CraftingStationId,
} from "@lorahworld/common/Crafting";

/** The station a right click on this aim opens the dialog at, or null. */
export function resolveCraftingStationRightClick(
  target: TWorldTargetRaycastHit | null,
  blockAt: (x: number, y: number, z: number) => WorldBlockDefinition | undefined,
): { cell: BlockCellPosition; station: CraftingStationId } | null {
  if (target?.kind !== "block") {
    return null;
  }
  const block = blockAt(...target.cell);
  const station = block ? findCraftingStationForBlockType(block.block_type) : null;
  if (!station) {
    return null;
  }
  return { cell: [target.cell[0], target.cell[1], target.cell[2]], station };
}

export interface ICraftingStationTargetHint {
  /** "Workbench". */
  title: string;
  /** "Right click to craft". */
  action: string;
}

/** What the HUD says under the crosshair about an aimed station, or null. */
export function describeCraftingStationTarget(
  block: WorldBlockDefinition | undefined,
): ICraftingStationTargetHint | null {
  if (!block) {
    return null;
  }
  const station = findCraftingStationForBlockType(block.block_type);
  if (!station) {
    return null;
  }
  return {
    title: getBlockTypeDefinition(block.block_type).display_name,
    action: station === "alchemy_table" ? "Right click to brew" : "Right click to craft",
  };
}

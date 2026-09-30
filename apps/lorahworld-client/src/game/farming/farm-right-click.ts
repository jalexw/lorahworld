// farm-right-click.ts
//
// What a right click does to the farm under the crosshair (see
// @lorahworld/common/Farming) — pure, from the aim, the blocks and the held
// item's use action, so the controls stay thin and the rules are tested:
//
// - a ripe crop or a full bee hive is harvested, whatever is held;
// - a hoe tills the ground the crosshair rests on — the cell on a level
//   patch of grass or dirt, a grass tuft or flower standing there (cleared),
//   or the top of a dirt block — by the same rules the server resolves
//   `tillSoil` with;
// - seeds are sown on the tilled soil under the crosshair.

import {
  createWorldBlock,
  type BlockCellPosition,
  type BlockType,
  type TWorldTargetRaycastHit,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import type { ItemUseAction } from "@lorahworld/common/Inventory";
import {
  canSowInCell,
  checkTillCell,
  getFarmBlockDefinition,
  isFarmBlockHarvestable,
  type ITerrainSurfaceSample,
} from "@lorahworld/common/Farming";

export type TFarmingRightClick =
  | { kind: "harvest"; cell: BlockCellPosition; block: WorldBlockDefinition }
  | { kind: "till"; cell: BlockCellPosition; clears: BlockType | null }
  | { kind: "plant"; cell: BlockCellPosition; crop: BlockType };

export interface IFarmingRightClickOpts {
  /** What the crosshair is on (see aimed-block-target.ts), or null. */
  target: TWorldTargetRaycastHit | null;
  /** The block in a cell, if any. */
  blockAt: (x: number, y: number, z: number) => WorldBlockDefinition | undefined;
  /** The terrain surface under a world point, if any. */
  terrainSurfaceAt: (x: number, z: number) => ITerrainSurfaceSample | null;
  /** The held item's use action (undefined for an empty hand). */
  held: ItemUseAction | undefined;
}

/** The cells a hoe might till for an aim: the one aimed at, then the one before it. */
function tillCandidates(target: TWorldTargetRaycastHit): BlockCellPosition[] {
  if (target.kind === "terrain") {
    return [target.place_cell];
  }
  return target.place_cell ? [target.cell, target.place_cell] : [target.cell];
}

/**
 * What a right click would do to the farm under the crosshair, or null
 * when it would do nothing farming-related (the held item's own use then
 * applies — or, for a hoe or seeds, nothing does).
 */
export function resolveFarmingRightClick({
  target,
  blockAt,
  terrainSurfaceAt,
  held,
}: IFarmingRightClickOpts): TFarmingRightClick | null {
  if (!target) {
    return null;
  }
  if (target.kind === "block") {
    const block = blockAt(...target.cell);
    if (block && isFarmBlockHarvestable(block)) {
      return { kind: "harvest", cell: target.cell, block };
    }
  }
  const blockTypeAt = (x: number, y: number, z: number): BlockType | undefined =>
    blockAt(x, y, z)?.block_type;
  if (held?.kind === "till") {
    for (const cell of tillCandidates(target)) {
      const check = checkTillCell(cell, { blockTypeAt, terrainSurfaceAt });
      if (check.ok) {
        return { kind: "till", cell, clears: check.clears };
      }
    }
    return null;
  }
  if (held?.kind === "plant") {
    const crop = getFarmBlockDefinition(held.block_type);
    if (
      crop?.soil_block !== undefined &&
      target.kind === "block" &&
      canSowInCell(target.cell, crop.soil_block, blockTypeAt)
    ) {
      return { kind: "plant", cell: target.cell, crop: crop.block_type };
    }
  }
  return null;
}

/**
 * The block a broken block leaves in its cell — a crop's soil — or null
 * when the cell is left empty. Mirrors the server (farm-block-breaks.ts),
 * so a harvest by breaking shows its soil at once.
 */
export function blockLeftBehindWhenBroken(
  block: WorldBlockDefinition,
): WorldBlockDefinition | null {
  const soil = getFarmBlockDefinition(block.block_type)?.soil_block;
  return soil !== undefined ? createWorldBlock(soil, block.position) : null;
}

/** The block a farming click shows at once, ahead of the server's word. */
export function optimisticFarmingBlock(
  action: TFarmingRightClick,
): WorldBlockDefinition | null {
  switch (action.kind) {
    case "till":
      return createWorldBlock("TILLED_SOIL", action.cell);
    case "plant":
      return createWorldBlock(action.crop, action.cell, { growth_stage: 0 });
    case "harvest":
      return null; // what a harvest yields is rolled by the server
  }
}

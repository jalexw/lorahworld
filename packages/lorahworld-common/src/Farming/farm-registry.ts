// farm-registry.ts
//
// Every growing block, keyed by GROWING_FARM_BLOCK_TYPES (so one without a
// definition is a type error), with the lookups the simulation, the client
// and the wiki use.

import type { BlockType } from "@/Blocks/BlockType";
import type { WorldBlockDefinition } from "@/Blocks/Block";
import {
  GROWING_FARM_BLOCK_TYPES,
  isGrowingFarmBlockType,
  type GrowingFarmBlockType,
  type IFarmBlockDefinition,
} from "./FarmBlockDefinition";
import { BEE_HIVE_FARM_BLOCK } from "./farm-blocks/bee-hive";
import { WHEAT_FARM_BLOCK } from "./farm-blocks/wheat";

export const FARM_BLOCK_DEFINITIONS: Record<GrowingFarmBlockType, IFarmBlockDefinition> = {
  BEE_HIVE: BEE_HIVE_FARM_BLOCK,
  WHEAT: WHEAT_FARM_BLOCK,
};

/** The farming definition of a block type, or null for one that never grows. */
export function getFarmBlockDefinition(block_type: BlockType): IFarmBlockDefinition | null {
  return isGrowingFarmBlockType(block_type) ? FARM_BLOCK_DEFINITIONS[block_type] : null;
}

export function listFarmBlockDefinitions(): readonly IFarmBlockDefinition[] {
  return GROWING_FARM_BLOCK_TYPES.map((block_type) => FARM_BLOCK_DEFINITIONS[block_type]);
}

/** The crops sown on a soil block (tilled soil grows wheat). */
export function listCropsSownOn(soil_block: BlockType): readonly IFarmBlockDefinition[] {
  return listFarmBlockDefinitions().filter(
    (definition) => definition.kind === "crop" && definition.soil_block === soil_block,
  );
}

/** Whether a block type is soil some crop is sown on. */
export function isSoilBlockType(block_type: BlockType): boolean {
  return listCropsSownOn(block_type).length > 0;
}

/** The last (harvestable) stage of a growing block. */
export function getFarmBlockLastStage(definition: IFarmBlockDefinition): number {
  return definition.stage_names.length - 1;
}

/** The name of the stage a growing block is at ("Ripe", "Half full"). */
export function getFarmBlockStageName(
  definition: IFarmBlockDefinition,
  stage: number,
): string {
  const last: number = getFarmBlockLastStage(definition);
  return definition.stage_names[Math.max(0, Math.min(last, stage))] ?? "";
}

/**
 * Whether a block in the world can be harvested right now: a growing
 * block at its last stage (a ripe crop, a full hive).
 */
export function isFarmBlockHarvestable(block: WorldBlockDefinition): boolean {
  const definition = getFarmBlockDefinition(block.block_type);
  return (
    definition !== null &&
    (block.growth_stage ?? 0) >= getFarmBlockLastStage(definition)
  );
}

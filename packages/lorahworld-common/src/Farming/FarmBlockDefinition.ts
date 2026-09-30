// FarmBlockDefinition.ts
//
// A growing block of the farming system, as data: how many stages it
// passes through and what they are called, how long each takes, what
// speeds it up, and what a harvest yields. A crop and a bee hive are the
// same thing to the system — a block that advances stage by stage and can
// be harvested at its last — so a new crop (carrots, say) or a new
// producer is one more definition, not a new code path.

import type { BlockType } from "@/Blocks/BlockType";
import type { IItemDropEntry } from "@/Inventory/item-drops";
import type { SkillTreeId } from "@/SkillTrees/SkillTreeId";
import type { TFarmGrowthBoost } from "./FarmGrowthBoost";

/**
 * The growing blocks: the bee hive, which fills with honey, and the wheat
 * crop. Every block type with `growth_stages` must have a definition here
 * (the farming tests hold the registry to it).
 */
export const GROWING_FARM_BLOCK_TYPES = [
  "BEE_HIVE",
  "WHEAT",
] as const satisfies readonly BlockType[];

export type GrowingFarmBlockType = (typeof GROWING_FARM_BLOCK_TYPES)[number];

export function isGrowingFarmBlockType(value: unknown): value is GrowingFarmBlockType {
  return (
    typeof value === "string" &&
    (GROWING_FARM_BLOCK_TYPES as readonly string[]).includes(value)
  );
}

/**
 * - `crop`: sown from seeds on a soil block, left behind as that soil when
 *   the crop is broken.
 * - `producer`: a block that fills with something to collect (a hive with
 *   honey) and is emptied rather than replanted.
 */
export type FarmBlockKind = "crop" | "producer";

/**
 * Which of the harvester's botany modifiers a harvested stack is scaled
 * by: the grain of a crop, a hive's honey, or the seeds a crop saves.
 */
export type HarvestYieldKind = "crop" | "honey" | "seeds";

/** One entry of a harvest's drop table, tagged with what it counts as. */
export interface IFarmHarvestDrop extends IItemDropEntry {
  readonly yield: HarvestYieldKind;
}

export interface IFarmHarvest {
  /** What the harvest is called in the HUD and the wiki ("Collect honey"). */
  readonly action_name: string;
  /** What it yields, before the harvester's botany skills. */
  readonly drops: readonly IFarmHarvestDrop[];
  /**
   * The stage a right-click harvest starts the block over at: a hive is
   * emptied, a crop is replanted from its seed.
   */
  readonly resets_to_stage: number;
  /** The skill tree a harvest trains (botany), and how much. */
  readonly skill_tree_id: SkillTreeId;
  readonly experience: number;
}

export interface IFarmBlockDefinition {
  readonly block_type: GrowingFarmBlockType;
  readonly kind: FarmBlockKind;
  readonly display_name: string;
  /**
   * The name of each growth stage, first to last (as many as the block
   * type's `growth_stages`); the last is the one that can be harvested.
   */
  readonly stage_names: readonly string[];
  /** Seconds each stage takes to grow into the next at the base pace. */
  readonly stage_growth_seconds: number;
  /** What speeds the growth up (see `FarmGrowthBoost.ts`). */
  readonly boosts: readonly TFarmGrowthBoost[];
  readonly harvest: IFarmHarvest;
  /**
   * A crop only: the block it is sown on (seeds are planted by right
   * clicking it) and which it leaves behind when broken.
   */
  readonly soil_block?: BlockType;
}

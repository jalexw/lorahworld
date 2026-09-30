// farm-growth.ts
//
// How fast a growing block grows, and how banked growth turns into
// stages. Pure: the surroundings arrive through an interface, so the
// server's farming step, the client and the tests share the numbers.
//
// Growth is counted in game ticks. A block's stage takes
// `stage_growth_seconds × tickrate` ticks at the base pace; every farming
// update adds the ticks elapsed times the block's growth multiplier (1 plus
// the sum of its boosts) to the progress it has banked, and a block whose
// progress reaches a stage's worth moves to the next stage and starts
// banking afresh.

import type { BlockCellPosition } from "@/Blocks/Block";
import type { BlockType } from "@/Blocks/BlockType";
import type { WeatherCondition } from "@/Atmosphere/WeatherCondition";
import type { IFarmBlockDefinition } from "./FarmBlockDefinition";
import type { TFarmGrowthBoost } from "./FarmGrowthBoost";

/**
 * How often (seconds) the farming step grows the world's growing blocks.
 * Growth is slow — minutes per stage — so once a second is plenty, and it
 * keeps the flower and water look-ups off every tick.
 */
export const FARMING_UPDATE_INTERVAL_SECONDS = 1 as const satisfies number;

/** The farming update's period in ticks (at least one). */
export function getFarmingUpdateIntervalTicks(tickrate: number): number {
  return Math.max(1, Math.round(FARMING_UPDATE_INTERVAL_SECONDS * tickrate));
}

/** Ticks one stage takes at the base pace. */
export function getFarmStageGrowthTicks(
  definition: IFarmBlockDefinition,
  tickrate: number,
): number {
  return Math.max(1, Math.round(definition.stage_growth_seconds * tickrate));
}

/** What the boosts of a block at a cell look at. */
export interface IFarmGrowthSurroundings {
  /** How many blocks of the given types lie within reach of the cell. */
  countBlocksNear(
    cell: BlockCellPosition,
    block_types: ReadonlySet<BlockType>,
    radius: number,
    vertical_radius: number,
  ): number;
  /** Whether open water lies within reach of the cell. */
  isWaterNear(cell: BlockCellPosition, radius: number, max_depth: number): boolean;
  /** The world's weather right now. */
  weather: WeatherCondition;
}

/** How much one boost adds for a block at a cell (0 when it does not apply). */
export function getFarmGrowthBoostBonus(
  boost: TFarmGrowthBoost,
  cell: BlockCellPosition,
  surroundings: IFarmGrowthSurroundings,
): number {
  switch (boost.kind) {
    case "nearby_blocks": {
      const count: number = surroundings.countBlocksNear(
        cell,
        new Set(boost.block_types),
        boost.radius,
        boost.vertical_radius,
      );
      return Math.min(boost.max_bonus, count * boost.bonus_per_block);
    }
    case "nearby_water":
      return surroundings.isWaterNear(cell, boost.radius, boost.max_depth)
        ? boost.bonus
        : 0;
    case "weather":
      return surroundings.weather === boost.weather ? boost.bonus : 0;
  }
}

/**
 * How many times the base pace a block at a cell grows: 1 plus every boost
 * that applies to it.
 */
export function getFarmGrowthMultiplier(
  definition: IFarmBlockDefinition,
  cell: BlockCellPosition,
  surroundings: IFarmGrowthSurroundings,
): number {
  let multiplier = 1;
  for (const boost of definition.boosts) {
    multiplier += getFarmGrowthBoostBonus(boost, cell, surroundings);
  }
  return multiplier;
}

/** The fastest a block can ever grow: every boost at its most. */
export function getMaxFarmGrowthMultiplier(definition: IFarmBlockDefinition): number {
  let multiplier = 1;
  for (const boost of definition.boosts) {
    multiplier += boost.kind === "nearby_blocks" ? boost.max_bonus : boost.bonus;
  }
  return multiplier;
}

export interface IFarmGrowthStep {
  /** The block's stage after the step. */
  stage: number;
  /** The progress banked towards the next stage after the step. */
  progress_ticks: number;
  /** Whether the step moved the block to a new stage. */
  advanced: boolean;
}

/**
 * One farming update of one block: bank `elapsed_ticks × multiplier` of
 * growth and move to the next stage once a stage's worth is banked. A
 * block moves at most one stage per update (the leftover is dropped, so a
 * long stall never skips a stage the clients would not see), and a block
 * at its last stage stays there with nothing banked.
 */
export function stepFarmGrowth(
  stage: number,
  progress_ticks: number,
  opts: {
    last_stage: number;
    stage_ticks: number;
    elapsed_ticks: number;
    multiplier: number;
  },
): IFarmGrowthStep {
  if (stage >= opts.last_stage) {
    return { stage: opts.last_stage, progress_ticks: 0, advanced: false };
  }
  const banked: number =
    progress_ticks + Math.max(0, opts.elapsed_ticks) * Math.max(0, opts.multiplier);
  if (banked < opts.stage_ticks) {
    return { stage, progress_ticks: banked, advanced: false };
  }
  return { stage: stage + 1, progress_ticks: 0, advanced: true };
}

/**
 * Roughly how long (seconds) a block takes to grow from one stage to its
 * last at a steady multiplier — for the wiki's "full in" figures.
 */
export function estimateFarmGrowthSeconds(
  definition: IFarmBlockDefinition,
  from_stage: number,
  multiplier: number,
): number {
  const stages: number = Math.max(0, definition.stage_names.length - 1 - from_stage);
  return (stages * definition.stage_growth_seconds) / Math.max(1e-9, multiplier);
}

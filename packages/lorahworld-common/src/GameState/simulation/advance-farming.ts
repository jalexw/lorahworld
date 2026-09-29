// advance-farming.ts
//
// The farming step: once every FARMING_UPDATE_INTERVAL_SECONDS, every
// growing block in the world (crops, bee hives — the world's
// `growth_progress` index, never a scan of every block) banks the ticks
// since the last update times its growth multiplier — flowers round a
// hive, water by a wheat field, the rain — and one that has banked a
// stage's worth moves to its next stage, logged as blockUpdated so clients
// redraw it and the new stage is persisted. Blocks grow wherever they are,
// whether or not a player is near.

import type { ILorahworldServerGameState } from "../game-state-schema";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import { setWorldBlockGrowthStage } from "@/Blocks/WorldBlockData";
import { getFarmBlockDefinition, getFarmBlockLastStage } from "@/Farming/farm-registry";
import {
  getFarmGrowthMultiplier,
  getFarmStageGrowthTicks,
  getFarmingUpdateIntervalTicks,
  stepFarmGrowth,
  type IFarmGrowthSurroundings,
} from "@/Farming/farm-growth";
import { createFarmGrowthSurroundings } from "./farm-world-lookups";

export interface IAdvanceFarmingOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  /** Records each stage change for this tick's broadcast + persistence. */
  log: (entry: TBlockEditLogEntry) => void;
}

/** Whether this tick is a farming update (one every interval). */
export function isFarmingUpdateTick(server_tick: number, tickrate: number): boolean {
  return server_tick % getFarmingUpdateIntervalTicks(tickrate) === 0;
}

/** Grow the world's growing blocks, if this tick is a farming update. */
export function advanceFarming(opts: IAdvanceFarmingOpts): void {
  const { state, config } = opts;
  if (!isFarmingUpdateTick(state.server_tick, config.tickrate)) {
    return;
  }
  const elapsed_ticks: number = getFarmingUpdateIntervalTicks(config.tickrate);
  const progress = state.blocks.growth_progress;
  // Built lazily: a world whose blocks are all fully grown looks nothing up
  let surroundings: IFarmGrowthSurroundings | null = null;
  for (const [key, banked] of Object.entries(progress)) {
    const block = state.blocks.blocks[key];
    const definition = block ? getFarmBlockDefinition(block.block_type) : null;
    if (!block || !definition) {
      delete progress[key]; // not a growing block (any more)
      continue;
    }
    const last_stage: number = getFarmBlockLastStage(definition);
    const stage: number = block.growth_stage ?? 0;
    if (stage >= last_stage) {
      continue; // ripe / full: waits to be harvested
    }
    surroundings ??= createFarmGrowthSurroundings(state, config.chunk_size);
    const step = stepFarmGrowth(stage, banked, {
      last_stage,
      stage_ticks: getFarmStageGrowthTicks(definition, config.tickrate),
      elapsed_ticks,
      multiplier: getFarmGrowthMultiplier(definition, block.position, surroundings),
    });
    if (!step.advanced) {
      progress[key] = step.progress_ticks;
      continue;
    }
    const grown = setWorldBlockGrowthStage(state.blocks, block.position, step.stage);
    if (grown) {
      opts.log({ kind: "blockUpdated", block: grown, by_uid: null });
    }
  }
}

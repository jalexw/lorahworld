import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { BlockCellPosition } from "@lorahworld/common/Blocks";
import { getWorldBlock } from "@lorahworld/common/Blocks";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import gameTick from "@/game-loop/game-tick";
import type { IGameTickStateBroadcaster } from "@/game-loop/IGameTickStateBroadcaster";

export interface IMineBlockThroughTicksOpts {
  state: ILorahworldServerGameState;
  uid: string;
  position: BlockCellPosition;
  /** Hotbar slot mined with; defaults to an empty (bare-hand) slot. */
  inventory_slot?: number;
  server_config: LorahworldServerConfig;
  world_id: WorldId;
  broadcaster: IGameTickStateBroadcaster;
  logger: ILogger;
  /** Upper bound on ticks, so a break that never completes fails the test. */
  max_ticks?: number;
}

export interface IMineBlockThroughTicksResult {
  state: ILorahworldServerGameState;
  /** Ticks run, the one carrying the start input included. */
  ticks: number;
}

/**
 * Test helper: mine a block the way a player holding the button does, through
 * whole game ticks — the first tick carries the startBreakingBlock input,
 * then empty ticks follow until the block gives way (or `max_ticks` pass).
 */
export function mineBlockThroughTicks({
  state,
  uid,
  position,
  inventory_slot = 9,
  server_config,
  world_id,
  broadcaster,
  logger,
  max_ticks = 10_000,
}: IMineBlockThroughTicksOpts): IMineBlockThroughTicksResult {
  let current: ILorahworldServerGameState = gameTick({
    state,
    inputs: [
      {
        type: "startBreakingBlock",
        uid,
        position,
        inventory_slot,
        timestamp: Date.now(),
      },
    ],
    server_config,
    world_id,
    world_time_epoch_ms: Date.now(),
    broadcaster,
    logger,
  }).state;
  let ticks = 1;
  while (getWorldBlock(current.blocks, position) && ticks < max_ticks) {
    current = gameTick({
      state: current,
      inputs: [],
      server_config,
      world_id,
      world_time_epoch_ms: Date.now(),
      broadcaster,
      logger,
    }).state;
    ticks++;
  }
  return { state: current, ticks };
}

export default mineBlockThroughTicks;

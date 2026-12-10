// post-tick-broadcast.ts
//
// After each tick, turn the world's final state and the logs drained from
// the builder into socket events, part by part (one module each in this
// folder), always in this order: who is in the world and its clock, who is
// in range of whom (../interest/), where everyone is, the mobs, what went
// out of range, the logs, the catch-up for arrivals, spawns, and last the
// terrain. The `broadcast.*` spans are what the server profiler reports
// (see the `server-performance` skill).

import { measurePerfSpan } from "@lorahworld/common/Perf";
import streamTerrain from "../stream-terrain";
import { createBroadcastContext } from "./broadcast-context";
import type { IPostTickBroadcastOptions } from "./IPostTickBroadcastOptions";
import {
  announcePlayerJoinedWorld,
  broadcastWorldPlayerList,
  didPlayerCountChangeThisTick,
} from "./broadcast-world-players";
import { broadcastTime } from "./broadcast-time";
import { broadcastPlayers } from "./broadcast-players";
import { broadcastMobStates } from "./broadcast-mobs";
import { broadcastOutOfRange } from "./broadcast-out-of-range";
import { BroadcastInterest, type IInterestUpdate } from "../interest";
import { broadcastCombatLog } from "./broadcast-combat-log";
import { broadcastBlockEdits } from "./broadcast-block-edits";
import { broadcastInventoryLog } from "./broadcast-inventory-log";
import { sendDroppedItemSnapshot } from "./inventory-snapshots";
import { sendSkillsSnapshot } from "./broadcast-skills";
import { broadcastDungeonLog, greetDungeonArrival } from "./broadcast-dungeon";
import { createTutorialBroadcasts } from "./broadcast-tutorial";
import { createNpcBroadcasts } from "./broadcast-npcs";
import { broadcastEmoteLog } from "./broadcast-emotes";
import { broadcastSpawnPointLog } from "./broadcast-spawn-points";
import { broadcastFishingLog, greetFishingArrival } from "./broadcast-fishing";
import { broadcastQuestLog } from "./broadcast-quests";
import { announcePlayersSpawned, announceUpcomingSpawns } from "./broadcast-spawns";

export default function postTickBroadcast(options: IPostTickBroadcastOptions): void {
  const ctx = createBroadcastContext(options);
  const { state, justJoinedPlayers } = options;

  if (didPlayerCountChangeThisTick(options)) {
    broadcastWorldPlayerList(ctx);
  }
  broadcastTime(ctx);
  for (const uid of justJoinedPlayers) {
    announcePlayerJoinedWorld(ctx, uid);
  }

  // Who is in range of whom: each player hears only of the players and
  // mobs near them (and their party), and forgets what went out of range
  const memory: BroadcastInterest = options.interest ?? new BroadcastInterest();
  const interest: IInterestUpdate = measurePerfSpan("broadcast.interest", () =>
    memory.advance({
      state,
      chunk_size: options.config.chunk_size,
      base_range: options.config.chunk_render_distance,
      reportedRange: options.reportedRange ?? ((): undefined => undefined),
    }),
  );
  measurePerfSpan("broadcast.players", (): void => broadcastPlayers(ctx, interest, memory));
  measurePerfSpan("broadcast.mobs", (): void => broadcastMobStates(ctx, interest));
  broadcastOutOfRange(ctx, interest);

  const tutorial = createTutorialBroadcasts(ctx);
  const npcs = createNpcBroadcasts(ctx);
  measurePerfSpan("broadcast.logs", (): void => {
    broadcastCombatLog(ctx, options.combatLog);
    broadcastBlockEdits(ctx, options.blockEdits);
    broadcastInventoryLog(ctx, options.inventoryLog);
    broadcastDungeonLog(ctx, options.dungeonLog ?? []);
    tutorial.broadcastTutorialLog(options.tutorialLog ?? []);
    npcs.broadcastNpcLog(options.npcLog ?? []);
    broadcastEmoteLog(ctx, options.emoteLog ?? []);
    broadcastSpawnPointLog(ctx, options.spawnPointLog ?? []);
    broadcastFishingLog(ctx, options.fishingLog ?? []);
    broadcastQuestLog(ctx, options.questLog ?? []);
  });

  // A player who just joined has never heard of what is already about:
  // catch them up, to their own room — the drops lying around, their own
  // skill trees, the dungeon or tutorial they arrived in, its NPCs, and
  // the fishing lines already out.
  for (const uid of justJoinedPlayers) {
    for (const dropped of Object.values(state.dropped_items)) {
      sendDroppedItemSnapshot(ctx, dropped, uid);
    }
    sendSkillsSnapshot(ctx, uid);
    greetDungeonArrival(ctx, uid);
    tutorial.greetTutorialArrival(uid);
    npcs.greetNpcArrival(uid);
    greetFishingArrival(ctx, state, uid);
  }

  announcePlayersSpawned(ctx, options.justSpawnedPlayers);
  announceUpcomingSpawns(ctx);

  // Terrain: pushes around players who joined or crossed into a new chunk,
  // and client queries answered within the tick's budget (stream-terrain.ts)
  streamTerrain({
    broadcaster: options.broadcaster,
    state,
    config: options.config,
    world_id: options.world_id,
    logger: options.logger,
    terrain_generator: options.terrain_generator,
    onChunkGenerated: options.onChunkGenerated,
    justJoinedPlayers,
    justRemovedPlayers: options.justRemovedPlayers,
    playersWhoChangedChunks: options.playersWhoChangedChunks,
    previousChunkIds: options.previousChunkIds,
    terrainQueries: options.terrainQueries,
    queryQueue: options.terrainQueryQueue,
    queryBudgetMs: options.terrainQueryBudgetMs,
  });
}

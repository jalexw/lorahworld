import type {
  IGameTickOutput,
  IGameTickRunOptions,
  TGameTickEvaluator,
} from "./TGameTickEvaluator";
import StateBuilder, {
  detectPortalContacts,
  type ILorahworldServerGameState,
  type IPlayerStateSnapshot,
  type IPortalContact,
  type TAdminPlayerCommandResult,
  type TDungeonLogEntry,
  type TTutorialLogEntry,
  type TNpcLogEntry,
  type TEmoteLogEntry,
  type TFishingLogEntry,
  type TSpawnPointLogEntry,
  type TQuestLogEntry,
} from "@lorahworld/common/GameState";
import type { TCombatLogEntry } from "@lorahworld/common/Combat";
import {
  isPersistedBlockEdit,
  type TBlockEditLogEntry,
  type TPersistedBlockEdit,
} from "@lorahworld/common/Blocks";
import type { TInventoryLogEntry } from "@lorahworld/common/Inventory";
import {
  getWorldDayLengthMs,
  getWorldTimeOfDayPhase,
} from "@lorahworld/common/WorldTime";
import { measurePerfSpan } from "@lorahworld/common/Perf";
import { simulateWithCombatLog } from "./simulate";
import postTickBroadcast from "./post-tick-broadcast";
import processInputs from "./process-inputs";
import { PRELOAD_TICK_DEADLINE_MS, preloadChunksAroundPlayers } from "./preload-chunks";
import { TerrainQueryQueue } from "./terrain-queries";
import gatherFreshlySpawnedPlayers from "./gather-freshly-spawned-players";
import gatherPlayersWhoChangedChunks, {
  mapPlayerChunkIds,
} from "./gather-players-who-changed-chunks";

function gameTick({
  inputs,
  server_config,
  world_id,
  world_time_epoch_ms,
  logger,
  debug = false,
  ...opts
}: IGameTickRunOptions): IGameTickOutput {
  const startTickRealWorldTime: number = Date.now();
  const tickStartedAt: number = performance.now();
  const server_tick: number = opts.state.server_tick;

  /** Initialize/load state to be modified by this game tick */
  const initialState: ILorahworldServerGameState = opts.state;
  if (typeof opts.hooks?.onStartTick === "function") {
    opts.hooks.onStartTick(initialState);
  }
  // Capture which chunk every player occupied before this tick so that chunk
  // border crossings can be detected after simulation.
  const chunkIdsBeforeTick = mapPlayerChunkIds(
    initialState,
    server_config.chunk_size,
  );
  const stateBuilder: StateBuilder = StateBuilder.fromGameState({
    state: initialState,
    config: server_config,
    logger,
  });
  // How far through its day the world's clock reads (the same world time the
  // tick's timeSync announces), so the simulation knows how dark it is — and
  // the clock itself, so it knows tonight's moon (a blood moon's monsters)
  const world_time_ms: number = Math.max(0, startTickRealWorldTime - world_time_epoch_ms);
  stateBuilder.setDaylightCycle(
    getWorldTimeOfDayPhase(world_time_ms, getWorldDayLengthMs(server_config)),
  );
  stateBuilder.setWorldTime(world_time_ms);

  /**
   * Process inputs/events from players to modify how they will act this tick
   */
  const { newPlayersThisTick, playersLeavingThisTick } = measurePerfSpan(
    "tick.processInputs",
    () => processInputs({ inputs, state: stateBuilder }),
  );
  // Combat resolved while processing inputs (melee swings, spell casts)
  const inputCombatLog: readonly TCombatLogEntry[] =
    stateBuilder.drainCombatLog();
  // Blocks placed / breaks begun or abandoned while processing inputs (and
  // zero-hardness blocks broken outright)
  const inputBlockEdits: readonly TBlockEditLogEntry[] =
    stateBuilder.drainBlockEdits();
  // Inventories changed while processing inputs (joins start one, block
  // edits consume from / drop onto the ground, menu reorders, throws)
  const inputInventoryLog: readonly TInventoryLogEntry[] =
    stateBuilder.drainInventoryLog();
  // Rifts an admin's command closed while processing inputs
  const inputDungeonLog: readonly TDungeonLogEntry[] =
    stateBuilder.drainDungeonLog();
  // Training dummies knocked down by the inputs' blows (in the tutorial)
  const inputTutorialLog: readonly TTutorialLogEntry[] =
    stateBuilder.drainTutorialLog();
  // Conversations with NPCs the inputs began or moved on
  const npcLog: readonly TNpcLogEntry[] = stateBuilder.drainNpcLog();
  // Emotes the inputs acted out
  const emoteLog: readonly TEmoteLogEntry[] = stateBuilder.drainEmoteLog();
  // Beds made players' spawn points by the inputs, and the joiners' beds
  const inputSpawnPointLog: readonly TSpawnPointLogEntry[] =
    stateBuilder.drainSpawnPointLog();
  // Lines the inputs cast or reeled in
  const inputFishingLog: readonly TFishingLogEntry[] =
    stateBuilder.drainFishingLog();

  const inputQuestLog: readonly TQuestLogEntry[] = stateBuilder.drainQuestLog();
  // Answers to the admin per-player commands applied while processing
  // inputs; handed to the hook only after the broadcast below
  const adminPlayerCommandResults: readonly TAdminPlayerCommandResult[] =
    stateBuilder.drainAdminPlayerCommandResults();
  // What the players who left this tick carried out, handed to the hook at
  // once so their persistence is queued in game-loop order
  const playerStateSnapshots: readonly IPlayerStateSnapshot[] =
    stateBuilder.drainPlayerStateSnapshots();
  if (
    playerStateSnapshots.length > 0 &&
    typeof opts.hooks?.onPlayerStateSnapshots === "function"
  ) {
    opts.hooks.onPlayerStateSnapshots(playerStateSnapshots);
  }
  const finalStateToSimulate: ILorahworldServerGameState =
    stateBuilder.exportState();

  if (typeof opts.hooks?.onFinishProcessInputs === "function") {
    opts.hooks.onFinishProcessInputs(finalStateToSimulate);
  }

  /**
   * All inputs / modifications from clients should have now been applied. Simulating one tick...
   */
  const {
    state: nextState,
    combatLog: simulateCombatLog,
    inventoryLog: simulateInventoryLog,
    blockEdits: simulateBlockEdits,
    dungeonLog: simulateDungeonLog,
    tutorialLog: simulateTutorialLog,
    spawnPointLog: simulateSpawnPointLog,
    fishingLog: simulateFishingLog,
    questLog: simulateQuestLog,
    npcLog: simulateNpcLog,
  } = measurePerfSpan("tick.simulate", () =>
    simulateWithCombatLog(finalStateToSimulate, server_config, logger),
  );
  // Every dungeon happening this tick, in order: rifts closed by commands,
  // then the simulation's. Progress and rifts go to the hook (persistence,
  // the main thread's bookkeeping); chat lines and status to the broadcast.
  const dungeonLog: readonly TDungeonLogEntry[] = [
    ...inputDungeonLog,
    ...simulateDungeonLog,
  ];
  if (dungeonLog.length > 0 && typeof opts.hooks?.onDungeonLog === "function") {
    opts.hooks.onDungeonLog(dungeonLog);
  }
  // Every block happening this tick, in order: the input pass's edits, then
  // the breaks the simulation carried to completion (or abandoned). Only the
  // placements and breaks change the world and go to persistence.
  const blockEdits: readonly TBlockEditLogEntry[] = [
    ...inputBlockEdits,
    ...simulateBlockEdits,
  ];
  const persistedBlockEdits: readonly TPersistedBlockEdit[] =
    blockEdits.filter(isPersistedBlockEdit);
  if (
    persistedBlockEdits.length > 0 &&
    typeof opts.hooks?.onBlockEditsApplied === "function"
  ) {
    opts.hooks.onBlockEditsApplied(persistedBlockEdits);
  }
  if (server_tick + 1 !== nextState.server_tick) {
    throw new Error(
      "Expected game simulation step to have increased server time by 1!",
    );
  }

  /**
   * All physics, AI, etc. should have been calculated and updated
   */

  if (typeof opts.hooks?.onFinishSimulate === "function") {
    opts.hooks.onFinishSimulate(nextState);
  }

  // Players standing inside a portal block after this tick's movement: report
  // them so the main thread can move them to the portal's destination world.
  if (typeof opts.hooks?.onPortalContacts === "function") {
    const portalContacts: readonly IPortalContact[] = measurePerfSpan(
      "tick.portalContacts",
      () => detectPortalContacts(nextState),
    );
    if (portalContacts.length > 0) {
      opts.hooks.onPortalContacts(portalContacts);
    }
  }

  // The chunks clients asked for and have not been sent yet; the game loop
  // keeps one across ticks, a lone tick answers its queries in full
  const terrainQueryQueue: TerrainQueryQueue =
    opts.terrain_query_queue ?? new TerrainQueryQueue();

  /**
   * Broadcast state
   */
  measurePerfSpan("tick.broadcast", () => postTickBroadcast({
    broadcaster: opts.broadcaster,
    state: nextState,
    config: server_config,
    world_id,
    world_time_epoch_ms,
    timestamp: startTickRealWorldTime,
    logger,
    justSpawnedPlayers: gatherFreshlySpawnedPlayers(nextState),
    justJoinedPlayers: newPlayersThisTick,
    justRemovedPlayers: playersLeavingThisTick,
    playersWhoChangedChunks: gatherPlayersWhoChangedChunks({
      previousChunkIds: chunkIdsBeforeTick,
      state: nextState,
      chunk_size: server_config.chunk_size,
    }),
    previousChunkIds: chunkIdsBeforeTick,
    terrainQueries: opts.terrain_queries ?? [],
    terrainQueryQueue,
    terrainQueryBudgetMs: opts.terrain_query_budget_ms,
    interest: opts.broadcast_interest,
    // A client streaming farther than the push radius sees mobs and
    // players as far out as its terrain reaches
    reportedRange: (uid: string): number | undefined => terrainQueryQueue.queryRadius(uid),
    onChunkGenerated: opts.hooks?.onChunkTerrainGenerated,
    combatLog: [...inputCombatLog, ...simulateCombatLog],
    blockEdits,
    inventoryLog: [...inputInventoryLog, ...simulateInventoryLog],
    dungeonLog,
    tutorialLog: [...inputTutorialLog, ...simulateTutorialLog],
    npcLog: [...npcLog, ...simulateNpcLog],
    emoteLog,
    spawnPointLog: [...inputSpawnPointLog, ...simulateSpawnPointLog],
    fishingLog: [...inputFishingLog, ...simulateFishingLog],
    questLog: [...inputQuestLog, ...simulateQuestLog],
    terrain_generator: opts.terrain_generator,
  }));

  // With time to spare, generate the chunks players are about to walk into
  // (a tick that already ran long leaves it for a quieter one)
  const preloadBudget: number = Math.min(
    opts.chunk_preload_budget_ms ?? 0,
    PRELOAD_TICK_DEADLINE_MS - (performance.now() - tickStartedAt),
  );
  if (preloadBudget > 0) {
    measurePerfSpan("terrain.preload", () =>
      preloadChunksAroundPlayers({
        state: nextState,
        config: server_config,
        world_id,
        terrain_generator: opts.terrain_generator,
        onChunkGenerated: opts.hooks?.onChunkTerrainGenerated,
        budget_ms: preloadBudget,
        now: (): number => performance.now(),
        // Out past each client's render distance, as its queries showed it
        queryRadius: (uid: string): number | undefined =>
          terrainQueryQueue.queryRadius(uid),
      }),
    );
  }

  if (
    adminPlayerCommandResults.length > 0 &&
    typeof opts.hooks?.onAdminPlayerCommandResults === "function"
  ) {
    opts.hooks.onAdminPlayerCommandResults(adminPlayerCommandResults);
  }

  /** onFinishTick Hook */
  if (typeof opts.hooks?.onFinishTick === "function") {
    opts.hooks.onFinishTick(nextState);
  }

  /**
   * End of game tick processing
   * Calculate how long this tick took based on system clock
   */
  const endTickRealWorldTime: number = Date.now();
  const tickProcessingTime: number =
    endTickRealWorldTime - startTickRealWorldTime;

  return {
    processing_duration: tickProcessingTime,
    stop: false,
    state: nextState,
  };
}

export default gameTick satisfies TGameTickEvaluator;
export { gameTick };

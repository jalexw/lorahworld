// world-worker.ts
//
// Runs a single world's authoritative game loop behind a message port. Its
// host starts one of these per live world, sends an `init` message to start
// it, forwards client inputs as `input` messages, and asks it to `shutdown`
// when the world empties out. The loop never touches the sockets or the
// storage: outbound game events and freshly generated terrain chunks are
// posted back to the host, which relays events to the world's room and
// persists chunks.
//
// The dedicated server runs each world on a thread of its own (its
// world.worker.ts hands this the worker's global scope); a game played
// offline runs its worlds in-process (local/in-process-world-worker.ts).

import { TUTORIAL_TERRAIN_GENERATOR_ID } from "@lorahworld/common/Tutorial";
import { GameLoop } from "@/game-loop";
import type { IGameTickHooks } from "@/game-loop";
import type { ISetupGameLoopEventListeners } from "@/game-loop";
import LorahworldServerGameStateBuilder, {
  snapshotAllPlayerStates,
  type ILorahworldServerGameState,
  type TDungeonLogEntry,
} from "@lorahworld/common/GameState";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import LOGGER from "@/utils/logger";
import debugLogGameState from "@/utils/debug-log-game-state";
import PostMessageGameTickStateBroadcaster from "./PostMessageGameTickStateBroadcaster";
import PlayerStateAutosave from "./player-state-autosave";
import type {
  IWorldInitMessage,
  IWorldSetTimeEpochMessage,
  IWorldSetWeatherMessage,
  IWorldSetMobSpawningMessage,
  IWorldSetInventoryOnDeathMessage,
  IWorldSetBuildingMessage,
  IWorldSetPvpMessage,
  IWorldSetDungeonPortalsMessage,
  IWorldCloseDungeonPortalMessage,
  IWorldSetPlayerPartyMessage,
  TMainToWorkerMessage,
  TWorkerToMainMessage,
  TWorldInputMessage,
} from "./world-messages";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type {
  DungeonTypeId,
  WorldDungeonProgress,
} from "@lorahworld/common/Dungeons";
import { isKnownTerrainGeneratorId } from "@lorahworld/common/ChunkTerrainGenerator";
import {
  getPerfSink,
  measurePerfSpan,
  setPerfSink,
  type IPerfSink,
} from "@lorahworld/common/Perf";
import type { IGameLoopProfiler } from "@/game-loop/IGameLoopProfiler";
import { WorldLoopProfiler } from "@/perf/WorldLoopProfiler";
import { parsePerfReportingConfig } from "@/utils/perf-config";


/** The message port a world runs behind: a worker's global scope, or one end of a channel. */
export interface IWorldWorkerScope {
  postMessage(message: TWorkerToMainMessage, transfer?: ArrayBuffer[]): void;
  addEventListener(
    type: "message",
    listener: (event: { data: unknown }) => void,
  ): void;
}

export interface IStartWorldWorkerOpts {
  /**
   * Set when the world shares its thread with its host (and other worlds):
   * the thread's perf sink is then only this world's profiler while one of
   * its ticks runs.
   */
  sharesThread?: boolean;
}

export interface IRunningWorldWorker {
  /** Stop the loop without waiting for it to wind down (what terminating a thread does). */
  dispose(): void;
}

/**
 * The profiler, made the thread's perf sink for the length of each tick (and
 * whatever was installed put back after).
 */
function sinkWhileTicking(profiler: WorldLoopProfiler): IGameLoopProfiler {
  let previous: IPerfSink | null = null;
  return {
    measure: <T>(label: string, fn: () => T): T => profiler.measure(label, fn),
    count: (label: string, n: number): void => profiler.count(label, n),
    beginTick: (server_tick: number): void => {
      previous = getPerfSink();
      setPerfSink(profiler);
      profiler.beginTick(server_tick);
    },
    endTick: (state: ILorahworldServerGameState): void => {
      profiler.endTick(state);
      setPerfSink(previous);
      previous = null;
    },
  };
}

/** Start answering the world messages arriving on `scope`. */
export function startWorldWorker(
  scope: IWorldWorkerScope,
  opts: IStartWorldWorkerOpts = {},
): IRunningWorldWorker {
  // Captured from GameLoop's setupListeners callback when the loop is built.
  let listeners: ISetupGameLoopEventListeners | null = null;
  let gameLoop: GameLoop | null = null;
  // Times the loop's ticks; installed as this thread's perf sink so the shared
  // simulation and terrain code reports its spans into it too.
  let profiler: WorldLoopProfiler | null = null;
  // The host's periodic autosave: asked for by an "autosave" message, taken
  // at the end of the next tick (see player-state-autosave.ts).
  const autosave: PlayerStateAutosave = new PlayerStateAutosave();

  /**
   * How often a player still standing inside the same portal is re-reported to
   * the main thread. Detection fires every tick (40/s) for as long as they
   * stay in; one report a second is plenty for the main thread to act on (and
   * to retry a swap it refused) without a message per tick per player.
   */
  const PORTAL_CONTACT_REPORT_INTERVAL_MS = 1_000 as const satisfies number;

  function buildHooks(
    config: LorahworldServerConfig,
    world_id: WorldId,
    persistWorldEdits: boolean,
  ): IGameTickHooks {
    if (typeof world_id !== 'string') {
      throw new TypeError("buildHooks expected 'world_id' to be a string!", {
        cause: `Received type '${typeof world_id}' instead of string!`
      })
    }

    const debug: boolean = config.debug;
    return {
      onStartTick: (state: ILorahworldServerGameState): void => {
        const server_tick: number = state.server_tick;
        if (debug && server_tick % config.ticks_per_game_day === 0) {
          if (server_tick === 0) {
            LOGGER.verbose(
              `[${world_id}] Start of game history! Game Tick = 0`,
            );
          }
          const fullDaysPassed: number = server_tick / config.ticks_per_game_day;
          if (fullDaysPassed > 0) {
            LOGGER.verbose(`[${world_id}] ${fullDaysPassed} days have passed!`);
          }
          LOGGER.verbose(`[${world_id}] Start of day ${fullDaysPassed}`);
        }
      },
      onFinishTick: (state: ILorahworldServerGameState): void => {
        if (debug && state.server_tick % 250 === 0) {
          debugLogGameState(state, "tick_end");
        }
        // Taken after the tick's departures were reported, so a player who
        // left this tick is not in it and every leave's write queues last
        const autosaved = autosave.takeDue(state);
        if (autosaved && autosaved.length > 0) {
          if (debug) {
            LOGGER.verbose(
              `[${world_id}] Autosaving the state of ${autosaved.length} player(s)...`,
            );
          }
          scope.postMessage({ type: "autosavePlayerStates", snapshots: autosaved });
        }
      },
      onChunkTerrainGenerated: !persistWorldEdits ? undefined : (chunk, terrains, blocks): void => {
        if (debug) {
          LOGGER.verbose(
            `[${world_id}] Generated terrain for chunk '${chunk.chunk_id}' (${terrains.length} definitions, ${blocks.length} blocks); requesting persistence...`,
          );
        }
        measurePerfSpan("persist.postChunk", () =>
          scope.postMessage({
            type: "persistChunk",
            chunk: {
              chunk_x: chunk.x,
              chunk_y: chunk.y,
              chunk_size: chunk.chunk_size,
            },
            terrains,
            blocks,
          }),
        );
      },
      onBlockEditsApplied: !persistWorldEdits ? undefined : (edits): void => {
        if (debug) {
          LOGGER.verbose(
            `[${world_id}] Players applied ${edits.length} block edit(s); requesting persistence...`,
          );
        }
        scope.postMessage({
          type: "persistBlockEdits",
          edits,
        });
      },
      onPlayerStateSnapshots: (snapshots): void => {
        // Saved on their way out: a return starts their autosaves afresh
        autosave.forget(snapshots.map((snapshot) => snapshot.uid));
        if (debug) {
          LOGGER.verbose(
            `[${world_id}] ${snapshots.length} player(s) left; requesting persistence of their state...`,
          );
        }
        scope.postMessage({
          type: "persistPlayerStates",
          snapshots,
        });
      },
      onPortalContacts: (contacts): void => {
        // Contacts re-fire every tick a player stays inside a portal; only
        // forward each (player, destination) pair once per report interval.
        const now: number = Date.now();
        const due = contacts.filter((contact): boolean => {
          const key = `${contact.uid}=>${contact.destination_world_id}`;
          const lastReportedAtMs: number | undefined =
            lastPortalContactReportAtMs.get(key);
          if (
            lastReportedAtMs !== undefined &&
            now - lastReportedAtMs < PORTAL_CONTACT_REPORT_INTERVAL_MS
          ) {
            return false;
          }
          lastPortalContactReportAtMs.set(key, now);
          return true;
        });
        if (due.length === 0) {
          return;
        }
        if (debug) {
          LOGGER.verbose(
            `[${world_id}] ${due.length} player(s) touched a portal; requesting world swap(s)...`,
          );
        }
        scope.postMessage({
          type: "portalContacts",
          contacts: due,
        });
      },
      onDungeonLog: (entries: readonly TDungeonLogEntry[]): void => {
        postDungeonLog(world_id, entries, debug);
      },
      onAdminPlayerCommandResults: (results): void => {
        if (debug) {
          LOGGER.verbose(
            `[${world_id}] Answered ${results.length} admin player command(s).`,
          );
        }
        scope.postMessage({
          type: "adminPlayerCommandResults",
          results,
        });
      },
    };
  }

  /**
   * Hand the main thread what it needs from a tick's dungeon log: the
   * dungeon's latest progress (to persist) and the rifts that opened or
   * closed here (to know which dungeons can still be reached).
   */
  function postDungeonLog(
    world_id: WorldId,
    entries: readonly TDungeonLogEntry[],
    debug: boolean,
  ): void {
    let progress: WorldDungeonProgress | null = null;
    const opened: { dungeon_world_id: WorldId; dungeon_type_id: DungeonTypeId }[] = [];
    const closed: WorldId[] = [];
    for (const entry of entries) {
      switch (entry.kind) {
        case "dungeonProgress":
          progress = entry.progress;
          continue;
        case "dungeonPortalOpened":
          opened.push({ dungeon_world_id: entry.dungeon_world_id, dungeon_type_id: entry.dungeon_type_id });
          continue;
        case "dungeonPortalClosed":
          closed.push(entry.dungeon_world_id);
          continue;
        case "worldMessage":
          continue;
      }
    }
    if (progress) {
      if (debug) {
        LOGGER.verbose(
          `[${world_id}] Dungeon progress: ${progress.slain_spawn_ids.length} slain${progress.cleared ? ", cleared" : ""}; requesting persistence...`,
        );
      }
      scope.postMessage({ type: "persistDungeonProgress", progress });
    }
    if (opened.length > 0 || closed.length > 0) {
      scope.postMessage({ type: "dungeonPortals", opened, closed });
    }
  }

  // (player uid => destination) => when that pairing was last reported. Lives
  // for the worker's (i.e. the world's) lifetime; bounded by the players who
  // ever touched a portal here.
  const lastPortalContactReportAtMs = new Map<string, number>();

  function handleInit(msg: IWorldInitMessage): void {
    const world_id: WorldId = msg.world_id;
    if (typeof world_id !== 'string') {
      throw new TypeError("handleInit expected 'world_id' to be a string!", {
        cause: `Received type '${typeof world_id}' instead of string!`
      })
    }

    if (gameLoop) {
      LOGGER.warn(
        `World worker for '${msg.world_id}' received a duplicate init message; ignoring.`,
      );
      return;
    }

    const config: LorahworldServerConfig = msg.config;
    LOGGER.verbose(`Starting game loop for world '${msg.world_id}' in worker thread.`);

    profiler = new WorldLoopProfiler({
      world_id,
      tickrate: config.tickrate,
      settings: msg.perf ?? parsePerfReportingConfig({}),
      onReport: (report): void => {
        scope.postMessage({ type: "perfReport", report });
      },
      warn: (message: string): void => LOGGER.warn(message),
    });
    // A thread of its own reports every span into this world's profiler. A
    // world sharing its thread only does while one of its ticks runs, so the
    // worlds beside it (and the host's own profiler) keep theirs.
    const loopProfiler: IGameLoopProfiler = opts.sharesThread
      ? sinkWhileTicking(profiler)
      : profiler;
    if (!opts.sharesThread) {
      setPerfSink(profiler);
    }

    gameLoop = new GameLoop({
      config,
      world_id,
      terrain_generator: msg.terrain_generator,
      world_time_epoch_ms: msg.world_time_epoch_ms,
      hooks: buildHooks(config, world_id, msg.persist_world_edits !== false),
      broadcaster: new PostMessageGameTickStateBroadcaster(
        (message, transfer): void => scope.postMessage(message, transfer),
      ),
      // The loop calls this synchronously in its constructor, so `listeners` is
      // populated before any input message is processed.
      setupListeners: (l: ISetupGameLoopEventListeners): void => {
        listeners = l;
      },
      logger: LOGGER,
      profiler: loopProfiler,
      onStopped: (state: ILorahworldServerGameState): void => {
        // Anyone still in the world (a deletion kicks players without a
        // leave; a graceful stop can beat a queued leave) carries their
        // state out now, ahead of the ack so the writes flush with the world
        const snapshots = snapshotAllPlayerStates(state);
        if (snapshots.length > 0) {
          LOGGER.verbose(
            `[${world_id}] Persisting the state of ${snapshots.length} player(s) still in the world at shutdown.`,
          );
          scope.postMessage({ type: "persistPlayerStates", snapshots });
        }
        // Rifts live only as long as their world runs: every one still open
        // closes with it
        const closed: WorldId[] = Object.keys(state.dungeon_portal_sites);
        if (closed.length > 0) {
          scope.postMessage({ type: "dungeonPortals", opened: [], closed });
        }
        scope.postMessage({ type: "stopped" });
      },
    });

    // Start the world from the terrain + blocks loaded out of Postgres on the
    // main thread. The mob spawning / despawning settings, movement friction
    // and terrain generator live in the game state so the simulation (spawn
    // and despawn gating, player physics, structure garrisons) reads them
    // without extra plumbing.
    const state: ILorahworldServerGameState = {
      ...structuredClone(
        LorahworldServerGameStateBuilder.defaultGameState(world_id, {
          mob_spawning: msg.mob_spawning,
          mob_despawning: msg.mob_despawning,
          ground_friction: msg.movement_friction?.ground_friction,
          air_friction: msg.movement_friction?.air_friction,
          atmosphere: msg.atmosphere,
          inventory_on_death: msg.inventory_on_death,
          dungeon_portals: msg.dungeon_portals,
          ...(msg.building ? { building: msg.building } : {}),
          ...(msg.pvp ? { pvp: msg.pvp } : {}),
          ...(msg.dungeon ? { dungeon: msg.dungeon } : {}),
          // The tutorial vale runs its course (steps, dummies, the rift out
          // to the default world) wherever it is the world's terrain
          ...(msg.terrain_generator === TUTORIAL_TERRAIN_GENERATOR_ID
            ? { tutorial: { exit_world_id: config.default_world_id } }
            : {}),
          ...(msg.terrain_generator && isKnownTerrainGeneratorId(msg.terrain_generator)
            ? { terrain_generator: msg.terrain_generator }
            : {}),
        }),
      ),
      terrain: msg.terrain,
      blocks: msg.blocks,
    };
    gameLoop.start(state);
  }

  function handleInput(msg: TWorldInputMessage): void {
    if (!listeners) {
      LOGGER.warn("World worker received an input before init; dropping it.");
      return;
    }
    switch (msg.kind) {
      case "join":
        listeners.addToJoinQueue(msg.req);
        return;
      case "move":
        if (msg.received_at !== undefined) {
          profiler?.noteInputReceived(msg.received_at);
        }
        listeners.setLastPlayerInputs(msg.input);
        return;
      case "leave":
        listeners.kickPlayer(msg.uid);
        return;
      case "queryTerrain":
        listeners.queryTerrain(msg.query);
        return;
      case "meleeAttack":
        listeners.meleeAttack(msg.attack);
        return;
      case "castSpell":
        listeners.castSpell(msg.cast);
        return;
      case "placeBlock":
        listeners.placeBlock(msg.request);
        return;
      case "startBreakingBlock":
        listeners.startBreakingBlock(msg.request);
        return;
      case "stopBreakingBlock":
        listeners.stopBreakingBlock(msg.request);
        return;
      case "tillSoil":
        listeners.tillSoil(msg.request);
        return;
      case "plantSeed":
        listeners.plantSeed(msg.request);
        return;
      case "harvestBlock":
        listeners.harvestBlock(msg.request);
        return;
      case "chestTransfer":
        listeners.chestTransfer(msg.request);
        return;
      case "moveInventoryItem":
        listeners.moveInventoryItem(msg.request);
        return;
      case "dropInventoryItem":
        listeners.dropInventoryItem(msg.request);
        return;
      case "equipItem":
        listeners.equipItem(msg.request);
        return;
      case "unequipItem":
        listeners.unequipItem(msg.request);
        return;
      case "selectHeldItem":
        listeners.selectHeldItem(msg.request);
        return;
      case "consumeInventoryItem":
        listeners.consumeInventoryItem(msg.request);
        return;
      case "craftItem":
        listeners.craftItem(msg.request);
        return;
      case "talkToNpc":
        listeners.talkToNpc(msg.request);
        return;
      case "shearMob":
        listeners.shearMob(msg.request);
        return;
      case "castFishingLine":
        listeners.castFishingLine(msg.request);
        return;
      case "reelFishingLine":
        listeners.reelFishingLine(msg.request);
        return;
      case "sleepInBed":
        listeners.sleepInBed(msg.request);
        return;
      case "dyeItem":
        listeners.dyeItem(msg.request);
        return;
      case "chooseDialogOption":
        listeners.chooseDialogOption(msg.request);
        return;
      case "suicide":
        listeners.suicide(msg.request);
        return;
      case "playEmote":
        listeners.playEmote(msg.request);
        return;
      case "startDrawingBow":
        listeners.startDrawingBow(msg.request);
        return;
      case "releaseBow":
        listeners.releaseBow(msg.request);
        return;
      case "spendSkillPoint":
        listeners.spendSkillPoint(msg.request);
        return;
      case "resetSkillTree":
        listeners.resetSkillTree(msg.request);
        return;
      case "setItemAbility":
        listeners.setItemAbility(msg.request);
        return;
      case "adminPlayerCommand":
        listeners.adminPlayerCommand(msg.command);
        return;
    }
  }

  function handleSetWorldTimeEpoch(msg: IWorldSetTimeEpochMessage): void {
    if (!gameLoop) {
      LOGGER.warn(
        "World worker received a setWorldTimeEpoch before init; dropping it.",
      );
      return;
    }
    LOGGER.verbose(
      `Rebasing world clock onto epoch '${msg.world_time_epoch_ms}' (admin set the time).`,
    );
    gameLoop.setWorldTimeEpochMs(msg.world_time_epoch_ms);
  }

  function handleSetWeather(msg: IWorldSetWeatherMessage): void {
    if (!gameLoop) {
      LOGGER.warn("World worker received a setWeather before init; dropping it.");
      return;
    }
    gameLoop.setWeather(msg.weather);
  }

  function handleSetMobSpawning(msg: IWorldSetMobSpawningMessage): void {
    if (!gameLoop) {
      LOGGER.warn(
        "World worker received a setMobSpawning before init; dropping it.",
      );
      return;
    }
    gameLoop.setMobSpawning(msg.mob_spawning);
  }

  function handleSetInventoryOnDeath(msg: IWorldSetInventoryOnDeathMessage): void {
    if (!gameLoop) {
      LOGGER.warn(
        "World worker received a setInventoryOnDeath before init; dropping it.",
      );
      return;
    }
    gameLoop.setInventoryOnDeath(msg.inventory_on_death);
  }

  function handleSetBuilding(msg: IWorldSetBuildingMessage): void {
    if (!gameLoop) {
      LOGGER.warn("World worker received a setBuilding before init; dropping it.");
      return;
    }
    gameLoop.setBuilding(msg.building);
  }

  function handleSetPvp(msg: IWorldSetPvpMessage): void {
    if (!gameLoop) {
      LOGGER.warn("World worker received a setPvp before init; dropping it.");
      return;
    }
    gameLoop.setPvp(msg.pvp);
  }

  function handleSetDungeonPortals(msg: IWorldSetDungeonPortalsMessage): void {
    if (!gameLoop) {
      LOGGER.warn(
        "World worker received a setDungeonPortals before init; dropping it.",
      );
      return;
    }
    gameLoop.setDungeonPortals(msg.dungeon_portals);
  }

  function handleCloseDungeonPortal(msg: IWorldCloseDungeonPortalMessage): void {
    if (!gameLoop) {
      LOGGER.warn(
        "World worker received a closeDungeonPortal before init; dropping it.",
      );
      return;
    }
    gameLoop.closeDungeonPortal(msg.dungeon_world_id);
  }

  function handleSetPlayerParty(msg: IWorldSetPlayerPartyMessage): void {
    if (!gameLoop) {
      // Nobody can be in a world that has not started
      return;
    }
    gameLoop.setPlayerParty(msg.uid, msg.party_id);
  }

  function handleAutosave(): void {
    if (!gameLoop) {
      // Nobody can be in a world that has not started
      return;
    }
    autosave.request();
  }

  function handleShutdown(): void {
    if (gameLoop) {
      // The loop bails before its next tick and fires onStopped(), which posts
      // the "stopped" ack back to the main thread.
      gameLoop.stop();
    } else {
      scope.postMessage({ type: "stopped" });
    }
  }

  scope.addEventListener("message", (event: { data: unknown }): void => {
    const msg = event.data as TMainToWorkerMessage;
    switch (msg.type) {
      case "init":
        handleInit(msg);
        return;
      case "input":
        handleInput(msg);
        return;
      case "setWorldTimeEpoch":
        handleSetWorldTimeEpoch(msg);
        return;
      case "setWeather":
        handleSetWeather(msg);
        return;
      case "setMobSpawning":
        handleSetMobSpawning(msg);
        return;
      case "setInventoryOnDeath":
        handleSetInventoryOnDeath(msg);
        return;
      case "setBuilding":
        handleSetBuilding(msg);
        return;
      case "setPvp":
        handleSetPvp(msg);
        return;
      case "setDungeonPortals":
        handleSetDungeonPortals(msg);
        return;
      case "closeDungeonPortal":
        handleCloseDungeonPortal(msg);
        return;
      case "setPlayerParty":
        handleSetPlayerParty(msg);
        return;
      case "autosave":
        handleAutosave();
        return;
      case "shutdown":
        handleShutdown();
        return;
    }
  });

  return {
    dispose: (): void => {
      gameLoop?.stop();
    },
  };
}

export default startWorldWorker;

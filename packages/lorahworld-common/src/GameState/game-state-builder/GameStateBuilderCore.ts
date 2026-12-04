// GameStateBuilderCore.ts
//
// The root of the game state builder's layers (see ../game-state-builder.ts):
// the state it holds, its config and logger, the per-tick logs and their
// drains, the sets of players the steps reckon with, and the world's terrain.

import type { ClientControlsInput } from "@/ClientControlsInput";
import type { ILogger } from "@/ILogger";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { WorldId } from "@/WorldDefinition";
import type { TerrainDefinition } from "@/Terrain";
import TerrainMap from "@/Terrain/TerrainMap";
import type ChunkCoordinates from "@/ChunkCoordinates";
import { isInputAllowedInGameMode } from "@/GameModes/world-interaction-inputs";
import { createDefaultPlayerStats, type PlayerStats } from "@/PlayerStats/PlayerStatsSchema";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type { ServerPlayerMovementData } from "../ServerPlayerMovementData";
import isPlayerAlive from "../isPlayerAlive";
import {
  gatherLivingAndDeadPlayers,
  type IGatherLivingAndDeadPlayersResult,
} from "../gatherLivingAndDeadPlayers";
import { getPlayerGameModeDefinition } from "../simulation/apply-admin-set-game-mode";
import GameStateLogs, { type TDrainedLog } from "./GameStateLogs";

interface IBaseStateBuilderOpts {
  logger: ILogger;
  config: LorahworldServerConfig;
}

export interface IServerDefaultGameStateBuilderConstructorOpts extends IBaseStateBuilderOpts {
  world_id: WorldId;
}

export interface IServerGameStateBuilderConstructorOpts extends IBaseStateBuilderOpts {
  state: ILorahworldServerGameState;
}

export abstract class GameStateBuilderCore {
  private _state: ILorahworldServerGameState;
  public readonly config: LorahworldServerConfig;
  protected readonly logger: ILogger;
  /** What the simulation records while this builder mutates the state; drained per tick. */
  protected readonly logs: GameStateLogs = new GameStateLogs();

  protected constructor({ state, config, logger }: IServerGameStateBuilderConstructorOpts) {
    this._state = state;
    this.config = config;
    this.logger = logger;
  }

  protected get state(): ILorahworldServerGameState {
    return this._state;
  }

  protected set state(newState: ILorahworldServerGameState) {
    this._state = newState;
  }

  public exportState(): ILorahworldServerGameState {
    return this.state;
  }

  protected get player_positions(): Record<string, ServerPlayerMovementData> {
    return this._state.player_positions;
  }

  protected get server_tick(): number {
    return this._state.server_tick;
  }

  protected get player_spawn_locations(): Record<string, [number, number, number]> {
    return this._state.player_spawn_locations;
  }

  protected get player_scheduled_spawns(): Record<string, number> {
    return this._state.player_scheduled_spawns;
  }

  protected get latest_player_inputs(): Record<string, ClientControlsInput> {
    return this._state.latest_player_inputs ?? {};
  }

  protected get users(): readonly string[] {
    return this._state.users;
  }

  public get currentPlayers(): Set<string> {
    return new Set(this._state.users);
  }

  /**
   * A player's stat block. Players who have joined always have one; the
   * default block stands in for anyone else (e.g. a uid mid-leave), so the
   * modifier formulas never see a missing record.
   */
  public getPlayerStats(uid: string): PlayerStats {
    return this._state.player_stats[uid] ?? createDefaultPlayerStats();
  }

  protected get deadPlayers(): Set<string> {
    return new Set<string>(this.users.filter((uid: string) => !isPlayerAlive(this._state, uid)));
  }

  protected get livingPlayers(): Set<string> {
    return new Set<string>(this.users.filter((uid: string) => isPlayerAlive(this._state, uid)));
  }

  /**
   * The living players the world reckons with as bodies (see
   * `GameModeDefinition.tangible`): everyone but spectators. These — not
   * every living player — are what monsters set on and spawn round, what
   * blows, arrows and auras reach, who pick up drops, breathe under water
   * and keep blocks out of the space they stand in.
   */
  protected get tangiblePlayers(): Set<string> {
    return new Set<string>(
      [...this.livingPlayers].filter(
        (uid: string): boolean => getPlayerGameModeDefinition(this._state, uid).tangible,
      ),
    );
  }

  public gatherLivingAndDeadPlayers(): IGatherLivingAndDeadPlayersResult {
    return gatherLivingAndDeadPlayers(this._state);
  }

  /**
   * Whether a player's game mode lets them act on the world (attack, build,
   * farm, open chests, drop or eat items): the game loop drops the world
   * interaction inputs of anyone it does not (a spectator).
   */
  public canPlayerInteract(uid: string): boolean {
    return getPlayerGameModeDefinition(this._state, uid).interacts;
  }

  /**
   * Whether a player's game mode lets them make an input of this type (see
   * `isInputAllowedInGameMode`): the game loop drops the rest.
   */
  public canPlayerMakeInput(uid: string, type: string): boolean {
    return isInputAllowedInGameMode(type, getPlayerGameModeDefinition(this._state, uid));
  }

  public get respawn_time(): number {
    return this.config.respawn_time;
  }

  public get chunk_size(): number {
    return this.config.chunk_size;
  }

  public get world_id(): WorldId {
    return this.state.world satisfies WorldId;
  }

  public get terrain(): TerrainMap {
    return new TerrainMap(this.world_id, this._state.terrain, this.config, {
      blocks: this._state.blocks,
    });
  }

  public set terrain(terrain: TerrainMap) {
    this._state.terrain = terrain.data;
  }

  protected loadChunk(chunk: ChunkCoordinates): readonly TerrainDefinition[] {
    const terrain = this.terrain;
    const terrains = terrain.loadChunkTerrains(chunk);
    this.terrain = terrain;
    return terrains;
  }

  // The tick pipeline drains each log once per tick (see GameStateLogs)

  public drainCombatLog(): TDrainedLog<"combat"> {
    return this.logs.drain("combat");
  }

  public drainBlockEdits(): TDrainedLog<"blockEdit"> {
    return this.logs.drain("blockEdit");
  }

  public drainInventoryLog(): TDrainedLog<"inventory"> {
    return this.logs.drain("inventory");
  }

  public drainAdminPlayerCommandResults(): TDrainedLog<"adminResult"> {
    return this.logs.drain("adminResult");
  }

  /** Snapshots of the players who left since the last drain (to persist). */
  public drainPlayerStateSnapshots(): TDrainedLog<"playerSnapshot"> {
    return this.logs.drain("playerSnapshot");
  }

  public drainDungeonLog(): TDrainedLog<"dungeon"> {
    return this.logs.drain("dungeon");
  }

  public drainTutorialLog(): TDrainedLog<"tutorial"> {
    return this.logs.drain("tutorial");
  }

  public drainNpcLog(): TDrainedLog<"npc"> {
    return this.logs.drain("npc");
  }

  public drainEmoteLog(): TDrainedLog<"emote"> {
    return this.logs.drain("emote");
  }

  public drainSpawnPointLog(): TDrainedLog<"spawnPoint"> {
    return this.logs.drain("spawnPoint");
  }

  public drainFishingLog(): TDrainedLog<"fishing"> {
    return this.logs.drain("fishing");
  }

  public drainQuestLog(): TDrainedLog<"quest"> {
    return this.logs.drain("quest");
  }
}

export default GameStateBuilderCore;

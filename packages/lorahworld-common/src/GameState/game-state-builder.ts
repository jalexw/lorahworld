// game-state-builder.ts
// Defines LorahworldServerGameStateBuilder
// Takes an input game state, allows chaining modifications to it, and then exporting it

import type { ILorahworldServerGameState } from "./game-state-schema";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { MeleeAttackRequest } from "@/SocketEvents/MeleeAttackRequest";
import type { CastSpellRequest } from "@/SocketEvents/CastSpellRequest";
import type { IGameStateBuilder } from "./IGameStateBuilder";
import type { ServerPlayerMovementData } from "./ServerPlayerMovementData";
import type { ServerProjectileState } from "@/Combat/ServerProjectileState";
import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import { getMobTypeDefinition } from "@/Combat/MobType";
import {
  getSpellDefinition,
  isSpellId,
  type SpellDefinition,
} from "@/Combat/Spell";
import {
  MELEE_ATTACK_DAMAGE,
  MELEE_ATTACK_RANGE,
  MELEE_ATTACK_ARC_RADIANS,
  MELEE_ATTACK_VERTICAL_REACH,
  MELEE_ATTACK_COOLDOWN_SECONDS,
  SPELL_CAST_HEIGHT,
  SPELL_CAST_FORWARD_OFFSET,
  MANA_REGEN_PER_SECOND,
  PLAYER_HITBOX_RADIUS,
  secondsToTicks,
} from "@/Combat/combat-constants";
import { isTargetInMeleeArc, aimDirection } from "@/Combat/combat-math";
import { groundSamplerForGameState } from "./ground-sampler";
import {
  damageMob,
  damagePlayer,
  simulateMobs,
  simulateProjectiles,
  spawnMobsIfDue,
  type ICombatSimulationOpts,
} from "./simulation";
import createDefaultGameState from "./createDefaultGameState";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import getPlayersWhoNeedSpawnScheduled from "./who-is-missing-on-spawn-schedule";
import isPlayerAlive from "./isPlayerAlive";
import {
  gatherLivingAndDeadPlayers,
  type IGatherLivingAndDeadPlayersResult,
} from "./gatherLivingAndDeadPlayers";
import { updatePlayerPosition, PHYSICS_FIXED_TIMESTEP } from "@/Physics";
import type { ILogger } from "@/ILogger";
import generateRandomSpawnLocation from "./generateRandomSpawnLocation";
import TerrainMap from "@/Terrain/TerrainMap";
import ChunkCoordinates from "@/ChunkCoordinates";
import type { TerrainDefinition } from "@/Terrain";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";
import type { WorldId } from "@/WorldDefinition";
import { DefaultCharacterAppearance } from "@/player";
import z from "zod";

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

const uuidSchema = z.string().uuid();

/**
 * @name LorahworldServerGameStateBuilder
 * @see ILorahworldServerGameState
 * @constructor IServerGameStateBuilderConstructorOpts
 */
export class LorahworldServerGameStateBuilder implements IGameStateBuilder {
  private _state: ILorahworldServerGameState;
  public readonly config: LorahworldServerConfig;
  protected readonly logger: ILogger;
  /**
   * Combat happenings recorded while this builder mutates the state (damage
   * dealt, projectiles spawned/removed, mobs dying). Drained by the tick
   * pipeline and turned into broadcast events; see {@link TCombatLogEntry}.
   */
  private combatLog: TCombatLogEntry[] = [];

  protected isValidUuid(val: unknown): val is string {
    return uuidSchema.safeParse(val).success;
  }

  public static defaultGameState(world: WorldId): ILorahworldServerGameState {
    if (typeof world !== 'string') {
      throw new TypeError("Expected 'world' to be a string!");
    }
    return createDefaultGameState(world);
  }

  public static defaultGameStateBuilder({
    world_id,
    config,
    logger
  }: IServerDefaultGameStateBuilderConstructorOpts): IGameStateBuilder {
    if (typeof world_id !== 'string') {
      throw new TypeError("Expected 'world_id' to be a string!");
    }
    const state: ILorahworldServerGameState = LorahworldServerGameStateBuilder.defaultGameState(world_id)
    const builder = new LorahworldServerGameStateBuilder({
      state,
      config,
      logger
    });
    return builder;
  }

  public static fromGameState({
    state,
    config,
    logger
  }: IServerGameStateBuilderConstructorOpts): LorahworldServerGameStateBuilder {
    return new LorahworldServerGameStateBuilder({
      config,
      logger,
      state
    });
  }

  protected get player_positions(): Record<string, ServerPlayerMovementData> {
    return this._state.player_positions;
  }

  protected get server_tick(): number {
    return this._state.server_tick;
  }

  protected get player_spawn_locations(): Record<
    string,
    [number, number, number]
  > {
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

  protected get state(): ILorahworldServerGameState {
    return this._state;
  }

  protected set state(newState: ILorahworldServerGameState) {
    this._state = newState;
  }

  public exportState(): ILorahworldServerGameState {
    return this.state;
  }

  protected constructor({
    state,
    config,
    logger
  }: IServerGameStateBuilderConstructorOpts) {
    this._state = state;
    this.config = config;
    this.logger = logger;
  }

  public joinGame(joinReq: WorldJoinRequest): void {
    if (joinReq.type !== "join") {
      throw new TypeError(
        "Invalid request instance to join game! type !== 'join'",
      );
    } else if (typeof joinReq.uid !== 'string' || !this.isValidUuid(joinReq.uid)) {
      throw new TypeError(
        "Invalid user ID to join game with!",
      );
    } else if (
      typeof joinReq.character !== 'object' ||
      !joinReq.character ||
      !this.isValidUuid(joinReq.character.character_id)
    ) {
      throw new TypeError(
        "Invalid character to join game with!",
      );
    }
    const uid: string = joinReq.uid;

    const state = this.state;

    const users: Set<string> = new Set(state.users);

    if (users.has(uid)) {
      throw new Error(`Player '${uid}' is already in the game!`);
    }
    users.add(uid);

    this.state = {
      ...state,
      users: [...users.values()],
      player_character_ids: {
        ...state.player_character_ids,
        [uid]: joinReq.character.character_id,
      },
      player_character_names: {
        ...state.player_character_names,
        [uid]: joinReq.character.name,
      },
      player_appearances: {
        ...state.player_appearances,
        [uid]: joinReq.character.appearance ?? DefaultCharacterAppearance,
      },
    };
  }

  public leaveGame(uid: string): void {
    if (typeof uid !== 'string' || !this.isValidUuid(uid)) {
      throw new TypeError(
        "Invalid user ID to remove from game!",
      );
    }
    if (this._state.latest_player_inputs) {
      delete this._state.latest_player_inputs[uid];
    }
    delete this._state.player_positions[uid];
    delete this._state.player_spawn_locations[uid];
    delete this._state.player_scheduled_spawns[uid];
    delete this._state.player_states[uid];
    delete this._state.player_last_death[uid];
    delete this._state.player_character_ids[uid];
    delete this._state.player_character_names[uid];
    delete this._state.player_appearances[uid];
    this._state.users = this._state.users.filter((u) => u !== uid);
    this.logger.verbose(`Removed player '${uid}' from game state!`);
  }

  public spawnPlayerFromSchedule(uid: string): void {
    if (typeof uid !== 'string' || !this.isValidUuid(uid)) {
      throw new TypeError(
        "Invalid user ID to spawn into game!",
      );
    }

    const state = this.state;
    const users = new Set<string>(this.state.users);

    if (!users.has(uid)) {
      throw new Error(
        `Player '${uid}' not found in players list! Can't spawn them!`,
      );
    }

    // Validate spawn time
    if (
      !(uid in state.player_scheduled_spawns) ||
      typeof state.player_scheduled_spawns[uid] !== "number"
    ) {
      throw new Error(`Player '${uid}' not found in spawn schedule!`);
    }
    const spawn_time: number = state.player_scheduled_spawns[uid];
    if (spawn_time !== state.server_tick) {
      throw new Error(
        "Wrong time to spawn player! Current time does not match specified spawn time!",
      );
    }

    // Validate spawn location
    const spawn_location: [number, number, number] | undefined =
      state.player_spawn_locations[uid];
    if (!spawn_location) {
      throw new Error(`Failed to load spawn location for player '${uid}'`);
    }

    // Player state options
    const max_health: number = this.config.max_health;
    const spawn_health: number = max_health;
    const max_mana: number = this.config.max_mana;
    const spawn_mana: number = max_mana;

    this.state = {
      ...this.state,
      player_positions: {
        ...this.state.player_positions,
        [uid]: {
          uid,
          position: spawn_location, // spawn position
          velocity: [0, 0, 0],
        },
      },
      player_states: {
        ...this.state.player_states,
        [uid]: {
          uid,
          health: spawn_health,
          max_health,
          mana: spawn_mana,
          max_mana,
        },
      },
    };
    return;
  }

  public get respawn_time(): number {
    return this.config.respawn_time;
  }

  public schedulePlayerSpawn(
    uid: string,
    time_ahead?: number | undefined,
  ): void {
    if (typeof uid !== "string" || !uid) {
      throw new TypeError(
        "Expected first argument to be a uid (as a string!)",
      );
    }

    const state: ILorahworldServerGameState = this.state;

    const users: Set<string> = new Set(state.users);
    if (!users.has(uid)) {
      throw new Error(
        `Player '${uid}' not found in users list! Cannot schedule them to be spawned!`,
      );
    }

    const spawn_location: [number, number, number] =
      generateRandomSpawnLocation();

    this.logger.verbose(
      `Generated spawn location for player '${uid}':` +
        `(${spawn_location[0].toFixed(2)},${spawn_location[1].toFixed(2)},${spawn_location[2].toFixed(2)})`,
    );

    const TIME_AHEAD: number =
      typeof time_ahead === "number" ? time_ahead : this.config.respawn_time;

    if (
      typeof TIME_AHEAD !== "number" ||
      isNaN(TIME_AHEAD) ||
      !Number.isInteger(TIME_AHEAD) ||
      TIME_AHEAD < 0
    ) {
      throw new TypeError(
        "Expected 'TIME_AHEAD' to be a non-negative integer!",
      );
    }

    const spawn_time: number = this.server_tick + TIME_AHEAD;
    this.state = {
      ...state,
      player_spawn_locations: {
        ...state.player_spawn_locations,
        [uid]: spawn_location,
      },
      player_scheduled_spawns: {
        ...state.player_scheduled_spawns,
        [uid]: spawn_time,
      },
      users: [...users.values()],
    };

    if (this.config.debug) {
      this.logger.verbose(
        `Scheduled player '${uid}' for spawn at ` +
          `(${spawn_location[0].toFixed(2)},${spawn_location[1].toFixed(2)},${spawn_location[2].toFixed(2)})` +
          `(scheduled at: '${spawn_time}') (current time: '${state.server_tick}')`,
      );
    }
  }

  public spawnPlayerImmediate(uid: string): void {
    if (typeof uid !== 'string' || !this.isValidUuid(uid)) {
      throw new TypeError("Expected first argument to be the uid of player to spawn!")
    }
    this.logger.verbose(
      `Scheduling player '${uid}' for immediate spawning!`,
    );
    this.schedulePlayerSpawn(uid, 0);
    this.spawnPlayerFromSchedule(uid);
    return;
  }

  public setLatestPlayerInputs(
    latest_updates: Map<string, ClientControlsInput>,
  ): void {
    const state = this.state;

    const latest_player_inputs = state.latest_player_inputs ?? {};
    for (const update of latest_updates.values()) {
      const uid = update.uid;
      latest_player_inputs[uid] = update;
    }
    this.state = {
      ...state,
      latest_player_inputs,
    };
    return;
  }

  public clearPlayerInputs(players: string | readonly string[]): void {
    if (!this._state.latest_player_inputs) {
      return;
    }
    const playersToClear: readonly string[] = Array.isArray(players)
      ? players
      : [players];
    for (const playerToClear of playersToClear) {
      if (typeof playerToClear !== "string") {
        throw new TypeError(
          "Expected a string representing a player uid, but received non-string!",
        );
      }
      if (playerToClear in this._state.latest_player_inputs) {
        delete this._state.latest_player_inputs[playerToClear];
      }
    }
  }

  protected get deadPlayers(): Set<string> {
    return new Set<string>(
      this.users.filter(
        (uid: string) => !isPlayerAlive(this._state, uid),
      ),
    );
  }

  protected get livingPlayers(): Set<string> {
    return new Set<string>(
      this.users.filter((uid: string) =>
        isPlayerAlive(this._state, uid),
      ),
    );
  }

  public scheduleDeadPlayerSpawns(): void {
    const server_tick: number = this.server_tick;
    const player_scheduled_spawns = this._state.player_scheduled_spawns;
    const deadPlayers: Set<string> = this.deadPlayers;
    const playersNeedingSpawnScheduled: readonly string[] =
      getPlayersWhoNeedSpawnScheduled({
        server_tick,
        player_scheduled_spawns,
        deadPlayers,
      });
    if (playersNeedingSpawnScheduled.length === 0) {
      return;
    }
    this.logger.verbose(
      `Scheduling spawn${
        playersNeedingSpawnScheduled.length === 1 ? "" : "s"
      } for ${playersNeedingSpawnScheduled.length} dead player${
        playersNeedingSpawnScheduled.length === 1 ? "" : "s"
      }`,
    );

    playersNeedingSpawnScheduled.forEach(
      (deadPlayerNeedingSpawn: string): void => {
        this.schedulePlayerSpawn(
          deadPlayerNeedingSpawn,
          this.config.respawn_time,
        );
        return;
      },
    );
  } // end of scheduleDeadPlayerSpawns()

  public applyScheduledPlayerSpawns(): void {
    const state: ILorahworldServerGameState = this._state;
    const freshSpawnedPlayers: Set<string> = new Set<string>();
    for (const deadPlayer of this.deadPlayers) {
      if (
        deadPlayer in state.player_scheduled_spawns &&
        typeof state.player_scheduled_spawns[deadPlayer] === "number"
      ) {
        const spawn_time: number = state.player_scheduled_spawns[deadPlayer];
        if (this.server_tick === spawn_time) {
          freshSpawnedPlayers.add(deadPlayer);
        }
      }
    }

    // Validation
    for (const newPlayer of freshSpawnedPlayers) {
      if (this.server_tick !== state.player_scheduled_spawns[newPlayer]) {
        throw new Error(
          "Expected spawn time to match the current time if user included in the 'fresh spawned players' set!",
        );
      }
      if (!state.player_spawn_locations[newPlayer]) {
        throw new Error(
          "Expected a spawn location to be set if this point was reached!",
        );
      }
    }

    for (const newPlayer of freshSpawnedPlayers) {
      this.spawnPlayerFromSchedule(newPlayer);
    }
  } // end of applyScheduledPlayerSpawns()

  public gatherLivingAndDeadPlayers(): IGatherLivingAndDeadPlayersResult {
    return gatherLivingAndDeadPlayers(this._state);
  }

  public updatePlayerPositions(): void {
    const sampleGroundHeight: TGroundHeightSampler = groundSamplerForGameState(
      this._state,
      this.config.chunk_size,
    );
    // The physics step is a fixed 1/60s slice, but the server ticks at
    // config.tickrate. Run however many fixed sub-steps this tick needs for
    // simulated time to keep tracking real time (e.g. 40 ticks/s alternates
    // between 1 and 2 sub-steps). Deriving the count from the tick counter
    // keeps the cadence deterministic, and matches client-side prediction,
    // which advances one fixed step per 1/60s of real time.
    const substepsPerTick: number =
      1 / (this.config.tickrate * PHYSICS_FIXED_TIMESTEP);
    const server_tick: number = this.server_tick;
    const substeps: number =
      Math.round((server_tick + 1) * substepsPerTick) -
      Math.round(server_tick * substepsPerTick);
    for (let substep = 0; substep < substeps; substep++) {
      for (const livingPlayer of this.livingPlayers) {
        const uid: string = livingPlayer;
        const movementData = this._state.player_positions[uid];
        if (!movementData) {
          throw new Error(
            `Failed to resolve movement data for player '${uid}'`,
          );
        }
        const position: [number, number, number] = movementData.position;
        const velocity: [number, number, number] = movementData.velocity;
        const lastInput: ClientControlsInput | undefined =
          this.latest_player_inputs[uid];

        // Update player position
        const [newPosition, newVelocity] = updatePlayerPosition(
          lastInput ?? null,
          position,
          velocity,
          sampleGroundHeight,
        );
        this._state.player_positions[uid] = {
          uid,
          position: newPosition,
          velocity: newVelocity,
          last_input_sequence: lastInput?.sequence,
        };
      }
    }
  }

  public drainCombatLog(): readonly TCombatLogEntry[] {
    const entries: TCombatLogEntry[] = this.combatLog;
    this.combatLog = [];
    return entries;
  }

  /** Ticks until an action described in seconds is available again. */
  protected combatCooldownTicks(seconds: number): number {
    return secondsToTicks(seconds, this.config.tickrate);
  }

  /**
   * The state, config, and combat log handed to each combat simulation step
   * (see `./simulation`). The living-player list is snapshotted here, so a
   * player killed part-way through a step still counts as a target for the
   * rest of it.
   */
  protected combatSimulationOpts(): ICombatSimulationOpts {
    return {
      state: this._state,
      config: this.config,
      logger: this.logger,
      livingPlayers: [...this.livingPlayers],
      log: (entry: TCombatLogEntry): void => {
        this.combatLog.push(entry);
      },
    };
  }

  public applyMeleeAttack(attack: MeleeAttackRequest): void {
    if (attack.type !== "meleeAttack") {
      throw new TypeError(
        "Invalid request instance for melee attack! type !== 'meleeAttack'",
      );
    }
    const uid: string = attack.uid;
    if (!this.isValidUuid(uid)) {
      throw new TypeError("Invalid user ID for melee attack!");
    }
    // Dead / unspawned attackers swing at nothing
    if (!isPlayerAlive(this._state, uid)) {
      return;
    }
    const playerState = this._state.player_states[uid];
    const movementData = this._state.player_positions[uid];
    if (!playerState || !movementData) {
      return;
    }
    const server_tick: number = this.server_tick;
    if (
      typeof playerState.melee_ready_tick === "number" &&
      server_tick < playerState.melee_ready_tick
    ) {
      return;
    }
    playerState.melee_ready_tick =
      server_tick + this.combatCooldownTicks(MELEE_ATTACK_COOLDOWN_SECONDS);

    const attack_yaw: number = Number.isFinite(attack.yaw) ? attack.yaw : 0;
    const attacker_position = movementData.position;
    const combatOpts: ICombatSimulationOpts = this.combatSimulationOpts();

    for (const mob of Object.values(this._state.mobs)) {
      const definition = getMobTypeDefinition(mob.mob_type_id);
      const inArc: boolean = isTargetInMeleeArc({
        attacker_position,
        attack_yaw,
        target_position: mob.position,
        target_radius: definition.hit_radius,
        range: MELEE_ATTACK_RANGE,
        arc_radians: MELEE_ATTACK_ARC_RADIANS,
        vertical_reach: MELEE_ATTACK_VERTICAL_REACH,
      });
      if (inArc) {
        damageMob(combatOpts, mob.mob_id, MELEE_ATTACK_DAMAGE, {
          kind: "player",
          uid,
        });
      }
    }

    for (const otherUid of combatOpts.livingPlayers) {
      if (otherUid === uid) {
        continue;
      }
      const otherMovement = this._state.player_positions[otherUid];
      if (!otherMovement) {
        continue;
      }
      const inArc: boolean = isTargetInMeleeArc({
        attacker_position,
        attack_yaw,
        target_position: otherMovement.position,
        target_radius: PLAYER_HITBOX_RADIUS,
        range: MELEE_ATTACK_RANGE,
        arc_radians: MELEE_ATTACK_ARC_RADIANS,
        vertical_reach: MELEE_ATTACK_VERTICAL_REACH,
      });
      if (inArc) {
        damagePlayer(combatOpts, otherUid, MELEE_ATTACK_DAMAGE, {
          kind: "player",
          uid,
        });
      }
    }
  }

  public applyCastSpell(cast: CastSpellRequest): void {
    if (cast.type !== "castSpell") {
      throw new TypeError(
        "Invalid request instance for spell cast! type !== 'castSpell'",
      );
    }
    const uid: string = cast.uid;
    if (!this.isValidUuid(uid)) {
      throw new TypeError("Invalid user ID for spell cast!");
    }
    if (!isSpellId(cast.spell_id)) {
      throw new TypeError(`Unknown spell to cast: '${String(cast.spell_id)}'`);
    }
    if (!isPlayerAlive(this._state, uid)) {
      return;
    }
    const playerState = this._state.player_states[uid];
    const movementData = this._state.player_positions[uid];
    if (!playerState || !movementData) {
      return;
    }
    const spell: SpellDefinition = getSpellDefinition(cast.spell_id);
    const server_tick: number = this.server_tick;
    if (
      typeof playerState.cast_ready_tick === "number" &&
      server_tick < playerState.cast_ready_tick
    ) {
      return;
    }
    if (playerState.mana < spell.mana_cost) {
      return;
    }
    playerState.mana -= spell.mana_cost;
    playerState.cast_ready_tick =
      server_tick + this.combatCooldownTicks(spell.cooldown_seconds);

    const yaw: number = Number.isFinite(cast.yaw) ? cast.yaw : 0;
    const pitch: number = Math.max(
      -Math.PI / 2,
      Math.min(Math.PI / 2, Number.isFinite(cast.pitch) ? cast.pitch : 0),
    );
    const direction: [number, number, number] = aimDirection(yaw, pitch);
    const projectileConfig = spell.projectile;
    const projectile: ServerProjectileState = {
      projectile_id: crypto.randomUUID(),
      projectile_type_id: projectileConfig.projectile_type_id,
      owner_uid: uid,
      position: [
        movementData.position[0] + direction[0] * SPELL_CAST_FORWARD_OFFSET,
        movementData.position[1] +
          SPELL_CAST_HEIGHT +
          direction[1] * SPELL_CAST_FORWARD_OFFSET,
        movementData.position[2] + direction[2] * SPELL_CAST_FORWARD_OFFSET,
      ],
      velocity: [
        direction[0] * projectileConfig.speed,
        direction[1] * projectileConfig.speed,
        direction[2] * projectileConfig.speed,
      ],
      damage: projectileConfig.damage,
      hit_radius: projectileConfig.hit_radius,
      spawned_at_tick: server_tick,
      expires_at_tick:
        server_tick +
        this.combatCooldownTicks(projectileConfig.lifetime_seconds),
    };
    this._state.projectiles[projectile.projectile_id] = projectile;
    this.combatLog.push({
      kind: "projectileSpawned",
      projectile: { ...projectile },
    });
  }

  public regenerateMana(): void {
    const manaPerTick: number = MANA_REGEN_PER_SECOND / this.config.tickrate;
    for (const uid of this.livingPlayers) {
      const playerState = this._state.player_states[uid];
      if (!playerState || playerState.mana >= playerState.max_mana) {
        continue;
      }
      playerState.mana = Math.min(
        playerState.max_mana,
        playerState.mana + manaPerTick,
      );
    }
  }

  public updateProjectiles(): void {
    simulateProjectiles(this.combatSimulationOpts());
  }

  public updateMobs(): void {
    simulateMobs(this.combatSimulationOpts());
  }

  public maybeSpawnMobs(): void {
    spawnMobsIfDue(this.combatSimulationOpts());
  }

  public get currentPlayers(): Set<string> {
    return new Set(this._state.users);
  }

  public get terrain(): TerrainMap {
    return new TerrainMap(this.world_id, this._state.terrain, this.config);
  }

  public set terrain(terrain: TerrainMap) {
    this._state.terrain = terrain.data;
  }

  protected loadChunk(chunk: ChunkCoordinates): readonly TerrainDefinition[] {
    const terrain = new TerrainMap(this.world_id, this._state.terrain, this.config);
    const terrains = terrain.loadChunkTerrains(chunk);
    this.terrain = terrain;
    return terrains;
  }

  public get chunk_size(): number {
    return this.config.chunk_size;
  }

  public get world_id(): WorldId {
    return this.state.world satisfies WorldId;
  }
}

export default LorahworldServerGameStateBuilder;

export type { IGameStateBuilder } from "./IGameStateBuilder";

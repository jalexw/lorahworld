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
import type { ServerMobState } from "@/Combat/ServerMobState";
import type { ServerProjectileState } from "@/Combat/ServerProjectileState";
import type { TCombatEntityRef, TCombatLogEntry } from "@/Combat/CombatLogEntry";
import {
  getMobTypeDefinition,
  listMobTypeDefinitions,
  type MobTypeDefinition,
} from "@/Combat/MobType";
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
  PLAYER_HITBOX_CENTER_HEIGHT,
  MAX_MOBS_PER_WORLD,
  MOB_SPAWN_INTERVAL_SECONDS,
  MOB_SPAWN_MIN_RADIUS,
  MOB_SPAWN_MAX_RADIUS,
  MOB_WANDER_CHANGE_MIN_SECONDS,
  MOB_WANDER_CHANGE_MAX_SECONDS,
  secondsToTicks,
} from "@/Combat/combat-constants";
import {
  isTargetInMeleeArc,
  distancePointToSegment,
  aimDirection,
} from "@/Combat/combat-math";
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
import {
  createTerrainHeightSampler,
  MAX_PLAYER_STEP_UP_HEIGHT,
  type TGroundHeightSampler,
} from "@/Terrain/TerrainGeometry";
import type { WorldId } from "@/WorldDefinition";
import { DefaultCharacterAppearance } from "@/player";
import z from "zod";

// Ground height samplers are cached per terrains-record instance and rebuilt
// whenever new terrain definitions have been generated into it.
const groundSamplerCache = new WeakMap<
  object,
  { terrain_count: number; sampler: TGroundHeightSampler }
>();

function groundSamplerForGameState(
  state: ILorahworldServerGameState,
  chunk_size: number,
): TGroundHeightSampler {
  const terrains = state.terrain.terrains;
  const terrain_count = Object.keys(terrains).length;
  const cached = groundSamplerCache.get(terrains);
  if (cached && cached.terrain_count === terrain_count) {
    return cached.sampler;
  }
  const sampler = createTerrainHeightSampler(
    Object.values(terrains),
    chunk_size,
  );
  groundSamplerCache.set(terrains, { terrain_count, sampler });
  return sampler;
}

function pointAlongSegment(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  t: number,
): [number, number, number] {
  return [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
    from[2] + (to[2] - from[2]) * t,
  ];
}

/**
 * Ground-locked movement for mobs: step horizontally, refusing (or sliding
 * along) rises taller than a player could step up — the same wall rule
 * player movement uses — and snap to the ground height at the destination.
 */
function moveAlongTerrain(
  position: readonly [number, number, number],
  stepX: number,
  stepZ: number,
  sampleGroundHeight: TGroundHeightSampler,
): [number, number, number] {
  const isBlocked = (atX: number, atZ: number): boolean =>
    sampleGroundHeight(atX, atZ) - position[1] > MAX_PLAYER_STEP_UP_HEIGHT;
  let x: number = position[0] + stepX;
  let z: number = position[2] + stepZ;
  if (isBlocked(x, z)) {
    if (!isBlocked(x, position[2])) {
      z = position[2];
    } else if (!isBlocked(position[0], z)) {
      x = position[0];
    } else {
      x = position[0];
      z = position[2];
    }
  }
  return [x, sampleGroundHeight(x, z), z];
}

function pickWeightedMobType(): MobTypeDefinition {
  const definitions: readonly MobTypeDefinition[] = listMobTypeDefinitions();
  const totalWeight: number = definitions.reduce(
    (sum, definition) => sum + definition.spawn_weight,
    0,
  );
  let roll: number = Math.random() * totalWeight;
  for (const definition of definitions) {
    roll -= definition.spawn_weight;
    if (roll <= 0) {
      return definition;
    }
  }
  const fallback = definitions[definitions.length - 1];
  if (!fallback) {
    throw new Error("No mob types registered!");
  }
  return fallback;
}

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

  protected damagePlayer(
    uid: string,
    amount: number,
    source: TCombatEntityRef,
  ): void {
    const playerState = this._state.player_states[uid];
    const movementData = this._state.player_positions[uid];
    if (!playerState || !movementData || playerState.health <= 0) {
      return;
    }
    const newHealth: number = Math.max(0, playerState.health - amount);
    playerState.health = newHealth;
    this.combatLog.push({
      kind: "entityDamaged",
      target: { kind: "player", uid },
      source,
      amount,
      position: [
        movementData.position[0],
        movementData.position[1] + PLAYER_HITBOX_CENTER_HEIGHT,
        movementData.position[2],
      ],
    });
    if (newHealth <= 0) {
      this._state.player_last_death[uid] = this.server_tick;
    }
  }

  protected damageMob(
    mob_id: string,
    amount: number,
    source: TCombatEntityRef,
  ): void {
    const mob = this._state.mobs[mob_id];
    if (!mob) {
      return;
    }
    const definition: MobTypeDefinition = getMobTypeDefinition(
      mob.mob_type_id,
    );
    const newHealth: number = Math.max(0, mob.health - amount);
    mob.health = newHealth;
    this.combatLog.push({
      kind: "entityDamaged",
      target: { kind: "mob", mob_id },
      source,
      amount,
      position: [
        mob.position[0],
        mob.position[1] + definition.hitbox_center_height,
        mob.position[2],
      ],
    });
    if (newHealth <= 0) {
      delete this._state.mobs[mob_id];
      this.combatLog.push({
        kind: "mobDespawned",
        mob_id,
        mob_type_id: mob.mob_type_id,
        position: mob.position,
        reason: "died",
      });
    }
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
        this.damageMob(mob.mob_id, MELEE_ATTACK_DAMAGE, {
          kind: "player",
          uid,
        });
      }
    }

    for (const otherUid of this.livingPlayers) {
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
        this.damagePlayer(otherUid, MELEE_ATTACK_DAMAGE, {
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
    const projectileIds: readonly string[] = Object.keys(
      this._state.projectiles,
    );
    if (projectileIds.length === 0) {
      return;
    }
    const sampleGroundHeight: TGroundHeightSampler = groundSamplerForGameState(
      this._state,
      this.config.chunk_size,
    );
    const dt: number = 1 / this.config.tickrate;
    const server_tick: number = this.server_tick;
    const livingPlayers: Set<string> = this.livingPlayers;

    for (const projectile_id of projectileIds) {
      const projectile = this._state.projectiles[projectile_id];
      if (!projectile) {
        continue;
      }
      const from: [number, number, number] = projectile.position;
      const to: [number, number, number] = [
        from[0] + projectile.velocity[0] * dt,
        from[1] + projectile.velocity[1] * dt,
        from[2] + projectile.velocity[2] * dt,
      ];

      // Sweep the per-tick travel segment against entity hitboxes and keep
      // the earliest hit so a projectile cannot pass through one target to
      // strike another behind it.
      let hit: {
        t: number;
        position: [number, number, number];
        apply: () => void;
      } | null = null;

      for (const mob of Object.values(this._state.mobs)) {
        const definition = getMobTypeDefinition(mob.mob_type_id);
        const center: [number, number, number] = [
          mob.position[0],
          mob.position[1] + definition.hitbox_center_height,
          mob.position[2],
        ];
        const { distance, t } = distancePointToSegment(center, from, to);
        if (
          distance <= projectile.hit_radius + definition.hit_radius &&
          (!hit || t < hit.t)
        ) {
          const mob_id: string = mob.mob_id;
          hit = {
            t,
            position: pointAlongSegment(from, to, t),
            apply: () =>
              this.damageMob(mob_id, projectile.damage, {
                kind: "player",
                uid: projectile.owner_uid,
              }),
          };
        }
      }

      for (const otherUid of livingPlayers) {
        // Casters are immune to their own projectiles
        if (otherUid === projectile.owner_uid) {
          continue;
        }
        const otherMovement = this._state.player_positions[otherUid];
        if (!otherMovement) {
          continue;
        }
        const center: [number, number, number] = [
          otherMovement.position[0],
          otherMovement.position[1] + PLAYER_HITBOX_CENTER_HEIGHT,
          otherMovement.position[2],
        ];
        const { distance, t } = distancePointToSegment(center, from, to);
        if (
          distance <= projectile.hit_radius + PLAYER_HITBOX_RADIUS &&
          (!hit || t < hit.t)
        ) {
          hit = {
            t,
            position: pointAlongSegment(from, to, t),
            apply: () =>
              this.damagePlayer(otherUid, projectile.damage, {
                kind: "player",
                uid: projectile.owner_uid,
              }),
          };
        }
      }

      if (hit) {
        delete this._state.projectiles[projectile_id];
        hit.apply();
        this.combatLog.push({
          kind: "projectileRemoved",
          projectile_id,
          position: hit.position,
          reason: "hit",
        });
        continue;
      }

      // Terrain impact: the sampler reports the highest surface, so flying
      // into a cliff face reads as the destination sinking below ground.
      const groundHeight: number = sampleGroundHeight(to[0], to[2]);
      if (to[1] <= groundHeight) {
        delete this._state.projectiles[projectile_id];
        this.combatLog.push({
          kind: "projectileRemoved",
          projectile_id,
          position: [to[0], Math.max(to[1], groundHeight), to[2]],
          reason: "hit",
        });
        continue;
      }

      if (server_tick >= projectile.expires_at_tick) {
        delete this._state.projectiles[projectile_id];
        this.combatLog.push({
          kind: "projectileRemoved",
          projectile_id,
          position: to,
          reason: "expired",
        });
        continue;
      }

      projectile.position = to;
    }
  }

  public updateMobs(): void {
    const mobIds: readonly string[] = Object.keys(this._state.mobs);
    if (mobIds.length === 0) {
      return;
    }
    const sampleGroundHeight: TGroundHeightSampler = groundSamplerForGameState(
      this._state,
      this.config.chunk_size,
    );
    const dt: number = 1 / this.config.tickrate;
    const server_tick: number = this.server_tick;
    const livingPlayers: readonly string[] = [...this.livingPlayers];

    for (const mob_id of mobIds) {
      const mob = this._state.mobs[mob_id];
      if (!mob) {
        continue;
      }
      const definition: MobTypeDefinition = getMobTypeDefinition(
        mob.mob_type_id,
      );

      // Aggro: chase the nearest living player within the aggro radius
      let targetUid: string | undefined;
      let targetPosition: [number, number, number] | undefined;
      let nearestDistance: number = Infinity;
      for (const uid of livingPlayers) {
        const playerMovement = this._state.player_positions[uid];
        if (!playerMovement) {
          continue;
        }
        const distance: number = Math.hypot(
          playerMovement.position[0] - mob.position[0],
          playerMovement.position[1] - mob.position[1],
          playerMovement.position[2] - mob.position[2],
        );
        if (distance <= definition.aggro_radius && distance < nearestDistance) {
          nearestDistance = distance;
          targetUid = uid;
          targetPosition = playerMovement.position;
        }
      }

      let moveYaw: number | null = null;
      let moveSpeed: number = 0;
      if (targetUid && targetPosition) {
        mob.target_uid = targetUid;
        const dx: number = targetPosition[0] - mob.position[0];
        const dz: number = targetPosition[2] - mob.position[2];
        const horizontalDistance: number = Math.hypot(dx, dz);
        mob.facing_yaw = Math.atan2(dx, dz);
        if (horizontalDistance <= definition.attack_range) {
          if (
            typeof mob.next_attack_tick !== "number" ||
            server_tick >= mob.next_attack_tick
          ) {
            this.damagePlayer(targetUid, definition.attack_damage, {
              kind: "mob",
              mob_id,
            });
            mob.next_attack_tick =
              server_tick +
              this.combatCooldownTicks(definition.attack_cooldown_seconds);
          }
        } else {
          moveYaw = mob.facing_yaw;
          moveSpeed = definition.move_speed;
        }
      } else {
        delete mob.target_uid;
        if (server_tick >= mob.next_wander_tick) {
          mob.wander_yaw = Math.random() * Math.PI * 2;
          const wanderSeconds: number =
            MOB_WANDER_CHANGE_MIN_SECONDS +
            Math.random() *
              (MOB_WANDER_CHANGE_MAX_SECONDS - MOB_WANDER_CHANGE_MIN_SECONDS);
          mob.next_wander_tick =
            server_tick + this.combatCooldownTicks(wanderSeconds);
        }
        moveYaw = mob.wander_yaw;
        moveSpeed = definition.wander_speed;
        mob.facing_yaw = mob.wander_yaw;
      }

      const previous: [number, number, number] = mob.position;
      let next: [number, number, number];
      if (moveYaw !== null && moveSpeed > 0) {
        next = moveAlongTerrain(
          previous,
          Math.sin(moveYaw) * moveSpeed * dt,
          Math.cos(moveYaw) * moveSpeed * dt,
          sampleGroundHeight,
        );
      } else {
        // Stationary mobs stay glued to the ground under them
        next = [
          previous[0],
          sampleGroundHeight(previous[0], previous[2]),
          previous[2],
        ];
      }
      mob.velocity = [
        (next[0] - previous[0]) / dt,
        0,
        (next[2] - previous[2]) / dt,
      ];
      mob.position = next;
    }
  }

  public maybeSpawnMobs(): void {
    const livingPlayers: readonly string[] = [...this.livingPlayers];
    // Empty worlds don't accumulate mobs (or spawn debt)
    if (livingPlayers.length === 0) {
      delete this._state.next_mob_spawn_tick;
      return;
    }
    const server_tick: number = this.server_tick;
    const spawnInterval: number = this.combatCooldownTicks(
      MOB_SPAWN_INTERVAL_SECONDS,
    );
    const next_mob_spawn_tick: number | undefined =
      this._state.next_mob_spawn_tick;
    if (typeof next_mob_spawn_tick !== "number") {
      this._state.next_mob_spawn_tick = server_tick + spawnInterval;
      return;
    }
    if (server_tick < next_mob_spawn_tick) {
      return;
    }
    this._state.next_mob_spawn_tick = server_tick + spawnInterval;
    if (Object.keys(this._state.mobs).length >= MAX_MOBS_PER_WORLD) {
      return;
    }

    const anchorUid: string | undefined =
      livingPlayers[Math.floor(Math.random() * livingPlayers.length)];
    const anchorMovement = anchorUid
      ? this._state.player_positions[anchorUid]
      : undefined;
    if (!anchorMovement) {
      return;
    }
    const angle: number = Math.random() * Math.PI * 2;
    const radius: number =
      MOB_SPAWN_MIN_RADIUS +
      Math.random() * (MOB_SPAWN_MAX_RADIUS - MOB_SPAWN_MIN_RADIUS);
    const x: number = anchorMovement.position[0] + Math.sin(angle) * radius;
    const z: number = anchorMovement.position[2] + Math.cos(angle) * radius;
    const sampleGroundHeight: TGroundHeightSampler = groundSamplerForGameState(
      this._state,
      this.config.chunk_size,
    );
    const definition: MobTypeDefinition = pickWeightedMobType();
    const facing_yaw: number = Math.random() * Math.PI * 2;
    const mob: ServerMobState = {
      mob_id: crypto.randomUUID(),
      mob_type_id: definition.mob_type_id,
      position: [x, sampleGroundHeight(x, z), z],
      velocity: [0, 0, 0],
      health: definition.max_health,
      facing_yaw,
      wander_yaw: facing_yaw,
      next_wander_tick: server_tick,
    };
    this._state.mobs[mob.mob_id] = mob;
    if (this.config.debug) {
      this.logger.verbose(
        `Spawned ${definition.mob_type_id} '${mob.mob_id}' at ` +
          `(${x.toFixed(2)},${mob.position[1].toFixed(2)},${z.toFixed(2)})`,
      );
    }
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

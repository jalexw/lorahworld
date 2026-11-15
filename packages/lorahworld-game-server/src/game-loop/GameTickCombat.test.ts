import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type {
  AnnounceEntityDamagedEvent,
  AnnounceEntityHealedEvent,
  AnnounceMobDespawnedEvent,
  AnnounceMobStateEvent,
  AnnouncePlayerSpawnScheduledEvent,
  AnnounceProjectileSpawnedEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import type { PlayerStateUpdatedEvent } from "@lorahworld/common/player";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import type { ServerMobState } from "@lorahworld/common/Combat";
import {
  MELEE_ATTACK_DAMAGE,
  MOB_DESPAWN_AFTER_SECONDS,
  MOB_DESPAWN_DISTANCE,
  getMobTypeDefinition,
  getSpellDefinition,
  secondsToTicks,
  type SpellDefinition,
} from "@lorahworld/common/Combat";

const server_config = ServerConfigLoader.load();
const FIREBALL: SpellDefinition = getSpellDefinition("fireball");
const MEND: SpellDefinition = getSpellDefinition("mend");

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "combat-tester",
      appearance: DefaultCharacterAppearance,
    },
  };
}

/** Where each spell caster's staff is: a cast names the focus casting it. */
const FIRE_STAFF_SLOT = 0;
const HEALING_STAFF_SLOT = 1;

/**
 * A state with one spawned player standing at the given position, holding
 * a fire staff and a healing staff.
 */
function stateWithSpawnedPlayerAt(
  uid: string,
  position: [number, number, number],
): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  state.player_positions[uid]!.position = position;
  const slots = [...state.player_inventories[uid]!.slots];
  slots[FIRE_STAFF_SLOT] = createInventoryItem("fire_staff", 1, 1);
  slots[HEALING_STAFF_SLOT] = createInventoryItem("healing_staff", 1, 1);
  state.player_inventories[uid] = { slots };
  return state;
}

function slimeAt(position: [number, number, number]): ServerMobState {
  return {
    mob_id: crypto.randomUUID(),
    mob_type_id: "slime",
    position,
    velocity: [0, 0, 0],
    health: getMobTypeDefinition("slime").max_health,
    facing_yaw: 0,
    wander_yaw: 0,
    next_wander_tick: Number.MAX_SAFE_INTEGER,
  };
}

describe("Game tick combat pipeline", () => {
  test("a meleeAttack input damages a mob and broadcasts entityDamaged + mobStateUpdated", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayerAt(uid, [0, 0, 0]);
    const mob = slimeAt([0, 0, 2]);
    state.mobs[mob.mob_id] = mob;

    const damagedEvents: AnnounceEntityDamagedEvent[] = [];
    const mobStateEvents: AnnounceMobStateEvent[] = [];
    const result = gameTick({
      state,
      inputs: [{ type: "meleeAttack", uid, yaw: 0, timestamp: Date.now() }],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        entityDamaged: (e) => damagedEvents.push(e),
        mobStateUpdated: (e) => mobStateEvents.push(e),
      }),
      logger,
    });

    expect(isValidGameState(result.state)).toBeTrue();
    expect(result.state.mobs[mob.mob_id]!.health).toBe(
      getMobTypeDefinition("slime").max_health - MELEE_ATTACK_DAMAGE,
    );
    expect(damagedEvents).toHaveLength(1);
    expect(damagedEvents[0]!.target).toEqual({
      kind: "mob",
      mob_id: mob.mob_id,
    });
    expect(damagedEvents[0]!.source).toEqual({ kind: "player", uid });
    // The surviving mob's per-tick snapshot went out too
    expect(
      mobStateEvents.filter((e) => e.mob_id === mob.mob_id),
    ).toHaveLength(1);
  });

  test("a castSpell input spends mana and broadcasts projectileSpawned + mana in playerStateUpdated", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayerAt(uid, [0, 0, 0]);

    const projectileEvents: AnnounceProjectileSpawnedEvent[] = [];
    const playerStateEvents: PlayerStateUpdatedEvent[] = [];
    const result = gameTick({
      state,
      inputs: [
        {
          type: "castSpell",
          uid,
          spell_id: "fireball",
          inventory_slot: FIRE_STAFF_SLOT,
          yaw: 0,
          pitch: 0.2,
          timestamp: Date.now(),
        },
      ],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        projectileSpawned: (e) => projectileEvents.push(e),
        playerStateUpdated: (e) => playerStateEvents.push(e),
      }),
      logger,
    });

    expect(isValidGameState(result.state)).toBeTrue();
    expect(projectileEvents).toHaveLength(1);
    expect(projectileEvents[0]!.owner).toEqual({ kind: "player", uid });
    expect(Object.keys(result.state.projectiles)).toHaveLength(1);
    const playerEvent = playerStateEvents.find((e) => e.uid === uid);
    expect(playerEvent).toBeDefined();
    // Mana regen for the tick happens after the cast, so allow for one tick's
    // worth of regeneration on top of the deduction.
    expect(playerEvent!.mana).toBeGreaterThanOrEqual(
      server_config.max_mana - FIREBALL.mana_cost,
    );
    expect(playerEvent!.mana).toBeLessThan(server_config.max_mana);
  });

  test("a castSpell input for a self-heal broadcasts entityHealed and the mended health", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayerAt(uid, [0, 0, 0]);
    state.player_states[uid]!.health = 20;
    if (MEND.effect.kind !== "self_heal") throw new Error("mend heals the caster");

    const healedEvents: AnnounceEntityHealedEvent[] = [];
    const projectileEvents: AnnounceProjectileSpawnedEvent[] = [];
    const playerStateEvents: PlayerStateUpdatedEvent[] = [];
    const result = gameTick({
      state,
      inputs: [
        {
          type: "castSpell",
          uid,
          spell_id: "mend",
          inventory_slot: HEALING_STAFF_SLOT,
          yaw: 0,
          pitch: 0,
          timestamp: Date.now(),
        },
      ],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        entityHealed: (e) => healedEvents.push(e),
        projectileSpawned: (e) => projectileEvents.push(e),
        playerStateUpdated: (e) => playerStateEvents.push(e),
      }),
      logger,
    });

    expect(isValidGameState(result.state)).toBeTrue();
    expect(projectileEvents).toHaveLength(0);
    expect(healedEvents).toHaveLength(1);
    expect(healedEvents[0]).toMatchObject({
      type: "entityHealed",
      world: DEFAULT_WORLD_ID,
      target: { kind: "player", uid },
      source: { kind: "player", uid },
      amount: MEND.effect.heal_amount,
    });
    const playerEvent = playerStateEvents.find((e) => e.uid === uid);
    expect(playerEvent).toBeDefined();
    expect(playerEvent!.health).toBe(20 + MEND.effect.heal_amount);
    expect(playerEvent!.mana).toBeGreaterThanOrEqual(
      server_config.max_mana - MEND.mana_cost,
    );
    expect(playerEvent!.mana).toBeLessThan(server_config.max_mana);
  });

  test("a mob adjacent to a player attacks them during simulation", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayerAt(uid, [0, 0, 0]);
    const mob = slimeAt([0, 0, 1]);
    state.mobs[mob.mob_id] = mob;

    const damagedEvents: AnnounceEntityDamagedEvent[] = [];
    const result = gameTick({
      state,
      inputs: [],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        entityDamaged: (e) => damagedEvents.push(e),
      }),
      logger,
    });

    expect(isValidGameState(result.state)).toBeTrue();
    const slimeDamage = getMobTypeDefinition("slime").attack_damage;
    expect(result.state.player_states[uid]!.health).toBe(
      server_config.max_health - slimeDamage,
    );
    expect(damagedEvents).toHaveLength(1);
    expect(damagedEvents[0]!.target).toEqual({ kind: "player", uid });
    expect(damagedEvents[0]!.source).toEqual({
      kind: "mob",
      mob_id: mob.mob_id,
    });
  });

  test("a suicide input kills the player, who is then respawned by the ordinary flow", () => {
    const uid = crypto.randomUUID();
    let state = stateWithSpawnedPlayerAt(uid, [0, 0, 0]);
    const health: number = state.player_states[uid]!.health;

    const damagedEvents: AnnounceEntityDamagedEvent[] = [];
    const spawnScheduledEvents: AnnouncePlayerSpawnScheduledEvent[] = [];
    const broadcaster = createNoOpGameTickStateBroadcaster({
      entityDamaged: (e) => damagedEvents.push(e),
      playerSpawnScheduled: (e) => spawnScheduledEvents.push(e),
    });
    const tick = (inputs: Parameters<typeof gameTick>[0]["inputs"]): void => {
      state = gameTick({
        state,
        inputs,
        server_config,
        world_id: DEFAULT_WORLD_ID,
        world_time_epoch_ms: Date.now(),
        broadcaster,
        logger,
      }).state;
    };

    // Move past the immediate spawn's own tick first (a death on the very
    // tick a spawn is scheduled for is re-spawned by that schedule)
    tick([]);
    tick([{ type: "suicide", uid, timestamp: Date.now() }]);

    expect(isValidGameState(state)).toBeTrue();
    expect(state.player_states[uid]!.health).toBe(0);
    expect(damagedEvents).toHaveLength(1);
    expect(damagedEvents[0]).toMatchObject({
      target: { kind: "player", uid },
      source: { kind: "player", uid },
      amount: health,
    });

    // The death's tick books the respawn like any other death (and every
    // tick until it lands re-announces it)...
    expect(spawnScheduledEvents.length).toBeGreaterThanOrEqual(1);
    expect(spawnScheduledEvents.at(-1)!.uid).toBe(uid);
    const spawnTick: number = spawnScheduledEvents.at(-1)!.spawn_time;
    expect(spawnTick).toBe(
      state.player_last_death[uid]! + server_config.respawn_time,
    );
    expect(spawnTick).toBeGreaterThan(state.server_tick);

    // ...and the player comes back at full health when it lands (the tick
    // whose simulation runs at the spawn tick applies it)
    while (state.server_tick <= spawnTick) {
      tick([]);
    }
    expect(isValidGameState(state)).toBeTrue();
    expect(state.player_states[uid]!.health).toBe(
      state.player_states[uid]!.max_health,
    );
    expect(state.player_states[uid]!.health).toBeGreaterThan(0);
  });

  test("a suicide input from an already-dead player is ignored", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayerAt(uid, [0, 0, 0]);
    state.server_tick += 1;
    state.player_states[uid]!.health = 0;
    state.player_last_death[uid] = state.server_tick;

    const damagedEvents: AnnounceEntityDamagedEvent[] = [];
    const result = gameTick({
      state,
      inputs: [{ type: "suicide", uid, timestamp: Date.now() }],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        entityDamaged: (e) => damagedEvents.push(e),
      }),
      logger,
    });

    expect(isValidGameState(result.state)).toBeTrue();
    expect(damagedEvents).toHaveLength(0);
  });

  test("a mob left far from every player is despawned by the tick loop and broadcast as such", () => {
    const uid = crypto.randomUUID();
    let state = stateWithSpawnedPlayerAt(uid, [0, 0, 0]);
    const nearby = slimeAt([0, 0, 3]);
    const distant = slimeAt([MOB_DESPAWN_DISTANCE + 20, 0, 0]);
    state.mobs[nearby.mob_id] = nearby;
    state.mobs[distant.mob_id] = distant;

    const despawnEvents: AnnounceMobDespawnedEvent[] = [];
    const broadcaster = createNoOpGameTickStateBroadcaster({
      mobDespawned: (e) => despawnEvents.push(e),
    });
    const ticksToSimulate: number =
      secondsToTicks(MOB_DESPAWN_AFTER_SECONDS, server_config.tickrate) + 2;
    for (let tick = 0; tick < ticksToSimulate; tick++) {
      // Keep the player pinned in place (the nearby slime keeps biting them,
      // but a wandering mob must not be allowed to carry itself out of
      // range by walking) so only the distant slime is ever far away.
      state.player_positions[uid]!.position = [0, 0, 0];
      state.player_states[uid]!.health = server_config.max_health;
      state.mobs[nearby.mob_id]!.position = [0, 0, 3];
      state = gameTick({
        state,
        inputs: [],
        server_config,
        world_id: DEFAULT_WORLD_ID,
        world_time_epoch_ms: Date.now(),
        broadcaster,
        logger,
      }).state;
    }

    expect(isValidGameState(state)).toBeTrue();
    expect(state.mobs[distant.mob_id]).toBeUndefined();
    expect(state.mobs[nearby.mob_id]).toBeDefined();
    expect(despawnEvents).toHaveLength(1);
    expect(despawnEvents[0]).toMatchObject({
      type: "mobDespawned",
      mob_id: distant.mob_id,
      mob_type_id: "slime",
      reason: "despawned",
    });
  });
});

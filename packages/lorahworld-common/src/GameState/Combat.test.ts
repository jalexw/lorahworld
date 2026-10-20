import { describe, expect, test } from "bun:test";
import { getProjectileImpactAmount } from "@/Combat/ServerProjectileState";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import isPlayerAlive from "./isPlayerAlive";
import MockServerConfig from "@/tests/MockServerConfig";
import { giveSpellFoci, spellFocusSlot } from "@/tests/giveSpellFoci";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { MeleeAttackRequest } from "@/SocketEvents/MeleeAttackRequest";
import type { CastSpellRequest } from "@/SocketEvents/CastSpellRequest";
import { DefaultCharacterAppearance } from "@/player";
import { MIDNIGHT_PHASE } from "@/WorldTime";
import type { ServerMobState } from "@/Combat/ServerMobState";
import {
  MANA_REGEN_PER_SECOND,
  MAX_HOSTILE_MOBS_PER_WORLD,
  MOB_SPAWN_MAX_RADIUS,
  MOB_SPAWN_MIN_RADIUS,
  MELEE_ATTACK_DAMAGE,
  MOB_DESPAWN_AFTER_SECONDS,
  MOB_DESPAWN_DISTANCE,
  secondsToTicks,
} from "@/Combat/combat-constants";
import { getSpellCastHeight } from "@/Combat/character-metrics";
import { getMobTypeDefinition } from "@/Combat/MobType";
import {
  getSpellDefinition,
  getSpellProjectile,
  type SpellDefinition,
  type SpellProjectileConfig,
} from "@/Combat/Spell";
import {
  createDefaultPlayerStats,
  PLAYER_STAT_BASE_VALUE,
} from "@/PlayerStats";

const config = MockServerConfig;
const FIREBALL: SpellDefinition = getSpellDefinition("fireball");
const WATERBALL: SpellDefinition = getSpellDefinition("waterball");
const WIND_GUST: SpellDefinition = getSpellDefinition("wind_gust");
const ROCK_BLAST: SpellDefinition = getSpellDefinition("rock_blast");
const HEALING_ORB: SpellDefinition = getSpellDefinition("healing_orb");
const MEND: SpellDefinition = getSpellDefinition("mend");

/** The projectile config of a spell the test knows launches one. */
function projectileOf(spell: SpellDefinition): SpellProjectileConfig {
  const projectile = getSpellProjectile(spell);
  if (!projectile) {
    throw new Error(`${spell.spell_id} launches no projectile`);
  }
  return projectile;
}

function joinRequestFor(uid: string, name: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name,
      appearance: DefaultCharacterAppearance,
    },
  };
}

/**
 * Builder with one spawned player moved to the given position (spawn
 * locations are random, so tests pin them down explicitly).
 */
function builderWithPlayerAt(
  uid: string,
  position: [number, number, number],
): LorahworldServerGameStateBuilder {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  }) as LorahworldServerGameStateBuilder;
  builder.joinGame(joinRequestFor(uid, `p${uid.slice(0, 6)}`));
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  state.player_positions[uid]!.position = position;
  giveSpellFoci(state, uid);
  return builder;
}

function addPlayerAt(
  builder: LorahworldServerGameStateBuilder,
  uid: string,
  position: [number, number, number],
): void {
  builder.joinGame(joinRequestFor(uid, `p${uid.slice(0, 6)}`));
  builder.spawnPlayerImmediate(uid);
  builder.exportState().player_positions[uid]!.position = position;
  giveSpellFoci(builder.exportState(), uid);
}

function slimeAt(
  position: [number, number, number],
  overrides: Partial<ServerMobState> = {},
): ServerMobState {
  return {
    mob_id: crypto.randomUUID(),
    mob_type_id: "slime",
    position,
    velocity: [0, 0, 0],
    health: getMobTypeDefinition("slime").max_health,
    facing_yaw: 0,
    wander_yaw: 0,
    next_wander_tick: 0,
    ...overrides,
  };
}

function meleeAttackFrom(uid: string, yaw: number): MeleeAttackRequest {
  return { type: "meleeAttack", uid, yaw, timestamp: 1 };
}

function fireballCastFrom(
  uid: string,
  yaw: number,
  pitch: number = 0,
): CastSpellRequest {
  return spellCastFrom(uid, "fireball", yaw, pitch);
}

function spellCastFrom(
  uid: string,
  spell_id: SpellDefinition["spell_id"],
  yaw: number,
  pitch: number = 0,
): CastSpellRequest {
  return {
    type: "castSpell",
    uid,
    spell_id,
    inventory_slot: spellFocusSlot(spell_id),
    yaw,
    pitch,
    timestamp: 1,
  };
}

describe("Player stats", () => {
  test("joining seeds the default stat block and leaving drops it", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);

    expect(builder.exportState().player_stats[uid]).toEqual(
      createDefaultPlayerStats(),
    );
    expect(builder.getPlayerStats(uid)).toEqual(createDefaultPlayerStats());

    builder.leaveGame(uid);
    expect(builder.exportState().player_stats[uid]).toBeUndefined();
    expect(isValidGameState(builder.exportState())).toBeTrue();
  });

  test("stats survive death and respawn", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_stats[uid]!.attack = PLAYER_STAT_BASE_VALUE * 3;
    state.player_states[uid]!.health = 0;

    builder.spawnPlayerImmediate(uid);

    expect(builder.exportState().player_stats[uid]!.attack).toBe(
      PLAYER_STAT_BASE_VALUE * 3,
    );
    expect(isPlayerAlive(builder.exportState(), uid)).toBeTrue();
  });

  test("Attack scales melee damage", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_stats[uid]!.attack = PLAYER_STAT_BASE_VALUE * 2;
    // Enough health to survive the doubled swing
    const mob = slimeAt([0, 0, 2], { health: MELEE_ATTACK_DAMAGE * 10 });
    state.mobs[mob.mob_id] = mob;

    builder.applyMeleeAttack(meleeAttackFrom(uid, 0));

    expect(state.mobs[mob.mob_id]!.health).toBe(
      MELEE_ATTACK_DAMAGE * 10 - MELEE_ATTACK_DAMAGE * 2,
    );
    expect(builder.drainCombatLog()[0]).toMatchObject({
      kind: "entityDamaged",
      amount: MELEE_ATTACK_DAMAGE * 2,
    });
  });

  test("Defense shrinks damage taken and the logged amount", () => {
    const attacker = crypto.randomUUID();
    const victim = crypto.randomUUID();
    const builder = builderWithPlayerAt(attacker, [0, 0, 0]);
    addPlayerAt(builder, victim, [0, 0, 1.5]);
    const state = builder.exportState();
    state.player_stats[victim]!.defense = PLAYER_STAT_BASE_VALUE * 2;

    builder.applyMeleeAttack(meleeAttackFrom(attacker, 0));

    expect(state.player_states[victim]!.health).toBe(
      config.max_health - MELEE_ATTACK_DAMAGE / 2,
    );
    expect(builder.drainCombatLog()[0]).toMatchObject({
      kind: "entityDamaged",
      target: { kind: "player", uid: victim },
      amount: MELEE_ATTACK_DAMAGE / 2,
    });
  });

  test("Defense also shrinks a mob's bite", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_stats[uid]!.defense = PLAYER_STAT_BASE_VALUE * 2;
    const slime = getMobTypeDefinition("slime");
    const mob = slimeAt([0, 0, slime.attack_range * 0.5]);
    state.mobs[mob.mob_id] = mob;

    builder.updateMobs();

    expect(state.player_states[uid]!.health).toBe(
      config.max_health - slime.attack_damage / 2,
    );
  });

  test("Stamina scales max health on spawn", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_stats[uid]!.stamina = PLAYER_STAT_BASE_VALUE * 2;
    state.player_states[uid]!.health = 0;

    builder.spawnPlayerImmediate(uid);

    const respawned = builder.exportState().player_states[uid]!;
    expect(respawned.max_health).toBe(config.max_health * 2);
    expect(respawned.health).toBe(config.max_health * 2);
  });

  test("Fire Magic scales a fireball but not a waterball", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_stats[uid]!.fire_magic = PLAYER_STAT_BASE_VALUE * 2;

    builder.applyCastSpell(fireballCastFrom(uid, 0, 0));
    const fireball = Object.values(state.projectiles)[0]!;
    expect(fireball.projectile_type_id).toBe("fireball");
    expect(getProjectileImpactAmount(fireball.impact)).toBe(getProjectileImpactAmount(projectileOf(FIREBALL).impact) * 2);

    // Clear the cooldown so the second cast is not refused
    state.player_states[uid]!.cast_ready_tick = 0;
    state.player_states[uid]!.mana = config.max_mana;
    builder.applyCastSpell(spellCastFrom(uid, "waterball", 0, 0));
    const waterball = Object.values(state.projectiles).find(
      (projectile) => projectile.projectile_type_id === "waterball",
    )!;
    expect(waterball).toBeDefined();
    expect(getProjectileImpactAmount(waterball.impact)).toBe(getProjectileImpactAmount(projectileOf(WATERBALL).impact));
  });

  test("Water Magic scales a waterball", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_stats[uid]!.water_magic = PLAYER_STAT_BASE_VALUE * 1.5;

    builder.applyCastSpell(spellCastFrom(uid, "waterball", 0, 0));

    const waterball = Object.values(state.projectiles)[0]!;
    expect(waterball.projectile_type_id).toBe("waterball");
    expect(getProjectileImpactAmount(waterball.impact)).toBeCloseTo(getProjectileImpactAmount(projectileOf(WATERBALL).impact) * 1.5, 9);
    expect(state.player_states[uid]!.mana).toBe(
      config.max_mana - WATERBALL.mana_cost,
    );
    expect(isValidGameState(state)).toBeTrue();
  });

  test("Wind Magic scales a wind gust but not a rock blast", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_stats[uid]!.wind_magic = PLAYER_STAT_BASE_VALUE * 2;

    builder.applyCastSpell(spellCastFrom(uid, "wind_gust", 0, 0));
    const gust = Object.values(state.projectiles)[0]!;
    expect(gust.projectile_type_id).toBe("wind_gust");
    expect(getProjectileImpactAmount(gust.impact)).toBe(getProjectileImpactAmount(projectileOf(WIND_GUST).impact) * 2);
    expect(state.player_states[uid]!.mana).toBe(
      config.max_mana - WIND_GUST.mana_cost,
    );

    // Clear the cooldown so the second cast is not refused
    state.player_states[uid]!.cast_ready_tick = 0;
    state.player_states[uid]!.mana = config.max_mana;
    builder.applyCastSpell(spellCastFrom(uid, "rock_blast", 0, 0));
    const rock = Object.values(state.projectiles).find(
      (projectile) => projectile.projectile_type_id === "rock_blast",
    )!;
    expect(rock).toBeDefined();
    expect(getProjectileImpactAmount(rock.impact)).toBe(getProjectileImpactAmount(projectileOf(ROCK_BLAST).impact));
    expect(isValidGameState(state)).toBeTrue();
  });

  test("Earth Magic scales a rock blast", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_stats[uid]!.earth_magic = PLAYER_STAT_BASE_VALUE * 1.5;

    builder.applyCastSpell(spellCastFrom(uid, "rock_blast", 0, 0));

    const rock = Object.values(state.projectiles)[0]!;
    expect(rock.projectile_type_id).toBe("rock_blast");
    expect(getProjectileImpactAmount(rock.impact)).toBeCloseTo(getProjectileImpactAmount(projectileOf(ROCK_BLAST).impact) * 1.5, 9);
    expect(rock.velocity[2]).toBeCloseTo(projectileOf(ROCK_BLAST).speed);
    expect(state.player_states[uid]!.mana).toBe(
      config.max_mana - ROCK_BLAST.mana_cost,
    );
    expect(isValidGameState(state)).toBeTrue();
  });
});

describe("Life magic and healing", () => {
  test("Mend restores the caster's health at once, scaled by Life Magic", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_stats[uid]!.life_magic = PLAYER_STAT_BASE_VALUE * 2;
    state.player_states[uid]!.health = 10;
    if (MEND.effect.kind !== "self_heal") throw new Error("mend heals the caster");

    builder.applyCastSpell(spellCastFrom(uid, "mend", 0, 0));

    expect(state.player_states[uid]!.health).toBe(
      10 + MEND.effect.heal_amount * 2,
    );
    expect(state.player_states[uid]!.mana).toBe(config.max_mana - MEND.mana_cost);
    expect(state.player_states[uid]!.cast_ready_tick).toBeGreaterThan(
      state.server_tick,
    );
    expect(Object.keys(state.projectiles)).toHaveLength(0);
    const log = builder.drainCombatLog();
    // The heal, then the life magic experience it earned
    expect(log.map((entry) => entry.kind)).toEqual(["entityHealed", "skillsUpdated"]);
    expect(log[0]).toMatchObject({
      kind: "entityHealed",
      target: { kind: "player", uid },
      source: { kind: "player", uid },
      amount: MEND.effect.heal_amount * 2,
    });
    expect(state.player_skills[uid]?.life_magic?.experience).toBe(
      MEND.effect.heal_amount * 2,
    );
    expect(isValidGameState(state)).toBeTrue();
  });

  test("Mend never heals past the maximum, and is refused at full health", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_states[uid]!.health = config.max_health - 1;

    builder.applyCastSpell(spellCastFrom(uid, "mend", 0, 0));
    expect(state.player_states[uid]!.health).toBe(config.max_health);
    expect(state.player_states[uid]!.mana).toBe(config.max_mana - MEND.mana_cost);
    expect(builder.drainCombatLog()[0]).toMatchObject({
      kind: "entityHealed",
      amount: 1,
    });

    // Already whole: the cast is ignored and the mana kept
    state.player_states[uid]!.cast_ready_tick = 0;
    builder.applyCastSpell(spellCastFrom(uid, "mend", 0, 0));
    expect(state.player_states[uid]!.mana).toBe(config.max_mana - MEND.mana_cost);
    expect(builder.drainCombatLog()).toHaveLength(0);
  });

  test("Mend ignores dead casters and casters who cannot afford it", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_states[uid]!.health = 10;
    state.player_states[uid]!.mana = MEND.mana_cost - 1;
    builder.applyCastSpell(spellCastFrom(uid, "mend", 0, 0));
    expect(state.player_states[uid]!.health).toBe(10);
    expect(builder.drainCombatLog()).toHaveLength(0);

    state.player_states[uid]!.mana = config.max_mana;
    state.player_states[uid]!.health = 0;
    builder.applyCastSpell(spellCastFrom(uid, "mend", 0, 0));
    expect(state.player_states[uid]!.health).toBe(0);
    expect(builder.drainCombatLog()).toHaveLength(0);
  });

  test("a healing orb carries a heal impact scaled by Life Magic, not by Fire Magic", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_stats[uid]!.life_magic = PLAYER_STAT_BASE_VALUE * 1.5;
    state.player_stats[uid]!.fire_magic = PLAYER_STAT_BASE_VALUE * 3;

    builder.applyCastSpell(spellCastFrom(uid, "healing_orb", 0, 0));

    const orb = Object.values(state.projectiles)[0]!;
    expect(orb.projectile_type_id).toBe("healing_orb");
    expect(orb.impact.kind).toBe("heal");
    expect(getProjectileImpactAmount(orb.impact)).toBeCloseTo(
      getProjectileImpactAmount(projectileOf(HEALING_ORB).impact) * 1.5,
      9,
    );
    expect(orb.velocity[2]).toBeCloseTo(projectileOf(HEALING_ORB).speed);
    expect(state.player_states[uid]!.mana).toBe(
      config.max_mana - HEALING_ORB.mana_cost,
    );
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a healing orb mends another player it strikes, capped at their maximum", () => {
    const caster = crypto.randomUUID();
    const ally = crypto.randomUUID();
    const builder = builderWithPlayerAt(caster, [0, 0, 0]);
    addPlayerAt(builder, ally, [0, 0, 5]);
    const state = builder.exportState();
    state.player_states[ally]!.health = 50;
    builder.applyCastSpell(spellCastFrom(caster, "healing_orb", 0, 0));
    builder.drainCombatLog();

    for (let tick = 0; tick < config.tickrate; tick++) {
      builder.updateProjectiles();
    }

    expect(state.player_states[ally]!.health).toBe(
      50 + getProjectileImpactAmount(projectileOf(HEALING_ORB).impact),
    );
    expect(Object.keys(state.projectiles)).toHaveLength(0);
    const log = builder.drainCombatLog();
    // Healing a player trains the caster's life magic
    expect(log.map((entry) => entry.kind).sort()).toEqual([
      "entityHealed",
      "projectileRemoved",
      "skillsUpdated",
    ]);
    expect(state.player_skills[caster]?.life_magic?.experience).toBe(
      getProjectileImpactAmount(projectileOf(HEALING_ORB).impact),
    );
    expect(log.find((entry) => entry.kind === "entityHealed")).toMatchObject({
      target: { kind: "player", uid: ally },
      source: { kind: "player", uid: caster },
      amount: getProjectileImpactAmount(projectileOf(HEALING_ORB).impact),
    });

    // A second orb into a nearly whole ally only closes the gap
    state.player_states[ally]!.health = config.max_health - 3;
    state.player_states[caster]!.cast_ready_tick = 0;
    builder.applyCastSpell(spellCastFrom(caster, "healing_orb", 0, 0));
    builder.drainCombatLog();
    for (let tick = 0; tick < config.tickrate; tick++) {
      builder.updateProjectiles();
    }
    expect(state.player_states[ally]!.health).toBe(config.max_health);
    expect(
      builder.drainCombatLog().find((entry) => entry.kind === "entityHealed"),
    ).toMatchObject({ amount: 3 });
  });

  test("a healing orb bursting on a whole ally logs no healing", () => {
    const caster = crypto.randomUUID();
    const ally = crypto.randomUUID();
    const builder = builderWithPlayerAt(caster, [0, 0, 0]);
    addPlayerAt(builder, ally, [0, 0, 5]);
    builder.applyCastSpell(spellCastFrom(caster, "healing_orb", 0, 0));
    builder.drainCombatLog();

    const state = builder.exportState();
    for (let tick = 0; tick < config.tickrate; tick++) {
      builder.updateProjectiles();
    }

    expect(state.player_states[ally]!.health).toBe(config.max_health);
    expect(Object.keys(state.projectiles)).toHaveLength(0);
    expect(builder.drainCombatLog().map((entry) => entry.kind)).toEqual([
      "projectileRemoved",
    ]);
  });

  test("a healing orb never turns back on its caster", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_states[uid]!.health = 10;
    // Straight up: the orb rises through the caster's own hitbox
    builder.applyCastSpell(spellCastFrom(uid, "healing_orb", 0, Math.PI / 2));
    for (let tick = 0; tick < 5; tick++) {
      builder.updateProjectiles();
    }
    expect(state.player_states[uid]!.health).toBe(10);
    expect(Object.keys(state.projectiles)).toHaveLength(1);
  });

  test("a healing orb mends a mob it strikes, never past its type's maximum", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    const slimeMax: number = getMobTypeDefinition("slime").max_health;
    const mob = slimeAt([0, 0, 6], { health: slimeMax - 5 });
    state.mobs[mob.mob_id] = mob;
    builder.applyCastSpell(spellCastFrom(uid, "healing_orb", 0, 0));
    builder.drainCombatLog();

    const maxTicks = Math.ceil(
      (8 / projectileOf(HEALING_ORB).speed) * config.tickrate,
    );
    for (let tick = 0; tick < maxTicks; tick++) {
      builder.updateProjectiles();
    }

    expect(state.mobs[mob.mob_id]!.health).toBe(slimeMax);
    expect(Object.keys(state.projectiles)).toHaveLength(0);
    const log = builder.drainCombatLog();
    // Healing a mob earns no experience
    expect(log.map((entry) => entry.kind).sort()).toEqual([
      "entityHealed",
      "projectileRemoved",
    ]);
    expect(log.find((entry) => entry.kind === "entityHealed")).toMatchObject({
      target: { kind: "mob", mob_id: mob.mob_id },
      amount: 5,
    });
    expect(isValidGameState(state)).toBeTrue();
  });
});

describe("Melee attacks", () => {
  test("a swing damages a mob in front of the attacker", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const mob = slimeAt([0, 0, 2]); // in front (yaw 0 faces +z)
    builder.exportState().mobs[mob.mob_id] = mob;

    builder.applyMeleeAttack(meleeAttackFrom(uid, 0));

    const state = builder.exportState();
    expect(state.mobs[mob.mob_id]!.health).toBe(
      getMobTypeDefinition("slime").max_health - MELEE_ATTACK_DAMAGE,
    );
    const log = builder.drainCombatLog();
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({
      kind: "entityDamaged",
      target: { kind: "mob", mob_id: mob.mob_id },
      source: { kind: "player", uid },
      amount: MELEE_ATTACK_DAMAGE,
    });
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a swing misses a mob behind the attacker", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const mob = slimeAt([0, 0, -2]);
    builder.exportState().mobs[mob.mob_id] = mob;

    builder.applyMeleeAttack(meleeAttackFrom(uid, 0));

    expect(builder.exportState().mobs[mob.mob_id]!.health).toBe(
      getMobTypeDefinition("slime").max_health,
    );
    expect(builder.drainCombatLog()).toHaveLength(0);
  });

  test("the swing cooldown blocks an immediate second swing", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const mob = slimeAt([0, 0, 2]);
    builder.exportState().mobs[mob.mob_id] = mob;

    builder.applyMeleeAttack(meleeAttackFrom(uid, 0));
    builder.applyMeleeAttack(meleeAttackFrom(uid, 0));

    expect(builder.exportState().mobs[mob.mob_id]!.health).toBe(
      getMobTypeDefinition("slime").max_health - MELEE_ATTACK_DAMAGE,
    );
  });

  test("a killing blow removes the mob and logs its death", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const mob = slimeAt([0, 0, 2], { health: MELEE_ATTACK_DAMAGE });
    builder.exportState().mobs[mob.mob_id] = mob;

    builder.applyMeleeAttack(meleeAttackFrom(uid, 0));

    const state = builder.exportState();
    expect(state.mobs[mob.mob_id]).toBeUndefined();
    const log = builder.drainCombatLog();
    expect(log.map((entry) => entry.kind)).toEqual([
      "entityDamaged",
      "mobDespawned",
    ]);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a swing damages another player in the arc", () => {
    const attacker = crypto.randomUUID();
    const victim = crypto.randomUUID();
    const builder = builderWithPlayerAt(attacker, [0, 0, 0]);
    addPlayerAt(builder, victim, [0, 0, 1.5]);

    builder.applyMeleeAttack(meleeAttackFrom(attacker, 0));

    const state = builder.exportState();
    expect(state.player_states[victim]!.health).toBe(
      config.max_health - MELEE_ATTACK_DAMAGE,
    );
    expect(state.player_states[attacker]!.health).toBe(config.max_health);
  });

  test("dead players cannot swing", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const mob = slimeAt([0, 0, 2]);
    const state = builder.exportState();
    state.mobs[mob.mob_id] = mob;
    state.player_states[uid]!.health = 0;

    builder.applyMeleeAttack(meleeAttackFrom(uid, 0));

    expect(state.mobs[mob.mob_id]!.health).toBe(
      getMobTypeDefinition("slime").max_health,
    );
  });
});

describe("Spell casts", () => {
  test("casting spends mana, starts the cooldown, and spawns a projectile", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);

    builder.applyCastSpell(fireballCastFrom(uid, 0, 0));

    const state = builder.exportState();
    expect(state.player_states[uid]!.mana).toBe(
      config.max_mana - FIREBALL.mana_cost,
    );
    expect(state.player_states[uid]!.cast_ready_tick).toBeGreaterThan(
      state.server_tick,
    );
    const projectiles = Object.values(state.projectiles);
    expect(projectiles).toHaveLength(1);
    const projectile = projectiles[0]!;
    expect(projectile.owner).toEqual({ kind: "player", uid });
    // Aimed flat along +z at full speed
    expect(projectile.velocity[0]).toBeCloseTo(0);
    expect(projectile.velocity[1]).toBeCloseTo(0);
    expect(projectile.velocity[2]).toBeCloseTo(projectileOf(FIREBALL).speed);
    const log = builder.drainCombatLog();
    expect(log).toHaveLength(1);
    expect(log[0]!.kind).toBe("projectileSpawned");
    expect(isValidGameState(state)).toBeTrue();
  });

  test("the cast leaves the caster at their character's own height", () => {
    const short = crypto.randomUUID();
    const tall = crypto.randomUUID();
    const builder = builderWithPlayerAt(short, [0, 0, 0]);
    addPlayerAt(builder, tall, [10, 0, 10]);
    const state = builder.exportState();
    const shortLook = { ...DefaultCharacterAppearance, height: 0.8 };
    const tallLook = { ...DefaultCharacterAppearance, height: 1.2 };
    state.player_appearances[short] = shortLook;
    state.player_appearances[tall] = tallLook;

    // Aimed flat, so the spawn height is exactly the caster's cast height
    builder.applyCastSpell(fireballCastFrom(short, 0, 0));
    builder.applyCastSpell(fireballCastFrom(tall, 0, 0));

    const spawnHeights = Object.values(builder.exportState().projectiles)
      .map((projectile) => projectile.position[1])
      .sort((a, b) => a - b);
    expect(spawnHeights).toHaveLength(2);
    expect(spawnHeights[0]).toBeCloseTo(getSpellCastHeight(shortLook));
    expect(spawnHeights[1]).toBeCloseTo(getSpellCastHeight(tallLook));
    expect(spawnHeights[1]).toBeGreaterThan(spawnHeights[0]! + 0.2);
    expect(isValidGameState(builder.exportState())).toBeTrue();
  });

  test("insufficient mana refuses the cast", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    builder.exportState().player_states[uid]!.mana = FIREBALL.mana_cost - 1;

    builder.applyCastSpell(fireballCastFrom(uid, 0, 0));

    const state = builder.exportState();
    expect(Object.keys(state.projectiles)).toHaveLength(0);
    expect(state.player_states[uid]!.mana).toBe(FIREBALL.mana_cost - 1);
  });

  test("the cast cooldown blocks an immediate second cast", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);

    builder.applyCastSpell(fireballCastFrom(uid, 0, 0));
    builder.applyCastSpell(fireballCastFrom(uid, 0, 0));

    const state = builder.exportState();
    expect(Object.keys(state.projectiles)).toHaveLength(1);
    expect(state.player_states[uid]!.mana).toBe(
      config.max_mana - FIREBALL.mana_cost,
    );
  });
});

describe("Projectile simulation", () => {
  test("a fireball flies toward a mob and damages it on impact", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    // Extra health so one fireball wounds rather than kills
    const mob = slimeAt([0, 0, 6], { health: 100 });
    state.mobs[mob.mob_id] = mob;
    builder.applyCastSpell(fireballCastFrom(uid, 0, 0));
    builder.drainCombatLog();

    // Enough ticks for ~6 units of flight
    const maxTicks = Math.ceil((8 / projectileOf(FIREBALL).speed) * config.tickrate);
    for (let tick = 0; tick < maxTicks; tick++) {
      builder.updateProjectiles();
    }

    expect(Object.keys(state.projectiles)).toHaveLength(0);
    expect(state.mobs[mob.mob_id]!.health).toBe(100 - getProjectileImpactAmount(projectileOf(FIREBALL).impact));
    const log = builder.drainCombatLog();
    // Wounding a mob trains the caster's fire magic
    expect(log.map((entry) => entry.kind).sort()).toEqual([
      "entityDamaged",
      "projectileRemoved",
      "skillsUpdated",
    ]);
    expect(state.player_skills[uid]?.fire_magic?.experience).toBe(
      getProjectileImpactAmount(projectileOf(FIREBALL).impact),
    );
    const removed = log.find((entry) => entry.kind === "projectileRemoved");
    expect(removed).toMatchObject({ reason: "hit" });
  });

  test("a fireball aimed at the ground explodes on the terrain", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    builder.applyCastSpell(fireballCastFrom(uid, 0, -Math.PI / 4));
    builder.drainCombatLog();

    const state = builder.exportState();
    const maxTicks = config.tickrate; // one second is plenty to fall ~1.6 units
    for (let tick = 0; tick < maxTicks; tick++) {
      builder.updateProjectiles();
    }

    expect(Object.keys(state.projectiles)).toHaveLength(0);
    const log = builder.drainCombatLog();
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({
      kind: "projectileRemoved",
      reason: "hit",
    });
  });

  test("a fireball that hits nothing expires after its lifetime", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    builder.applyCastSpell(fireballCastFrom(uid, 0, Math.PI / 4)); // upward
    builder.drainCombatLog();

    const state = builder.exportState();
    const projectile = Object.values(state.projectiles)[0]!;
    while (state.server_tick <= projectile.expires_at_tick) {
      builder.updateProjectiles();
      state.server_tick += 1;
    }

    expect(Object.keys(state.projectiles)).toHaveLength(0);
    const log = builder.drainCombatLog();
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({
      kind: "projectileRemoved",
      reason: "expired",
    });
  });

  test("a fireball never hits its caster", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    // Aim straight down through the caster's own hitbox
    builder.applyCastSpell(fireballCastFrom(uid, 0, -Math.PI / 2));
    builder.drainCombatLog();

    const state = builder.exportState();
    for (let tick = 0; tick < config.tickrate; tick++) {
      builder.updateProjectiles();
    }

    expect(state.player_states[uid]!.health).toBe(config.max_health);
  });

  test("a fireball damages another player it strikes", () => {
    const caster = crypto.randomUUID();
    const victim = crypto.randomUUID();
    const builder = builderWithPlayerAt(caster, [0, 0, 0]);
    addPlayerAt(builder, victim, [0, 0, 5]);
    builder.applyCastSpell(fireballCastFrom(caster, 0, 0));
    builder.drainCombatLog();

    const state = builder.exportState();
    for (let tick = 0; tick < config.tickrate; tick++) {
      builder.updateProjectiles();
    }

    expect(state.player_states[victim]!.health).toBe(
      config.max_health - getProjectileImpactAmount(projectileOf(FIREBALL).impact),
    );
    expect(Object.keys(state.projectiles)).toHaveLength(0);
  });
});

describe("Mob AI", () => {
  test("a mob chases a player inside its aggro radius", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    const mob = slimeAt([0, 0, 5]);
    state.mobs[mob.mob_id] = mob;

    const distanceBefore = mob.position[2];
    builder.updateMobs();

    const after = state.mobs[mob.mob_id]!;
    expect(after.position[2]).toBeLessThan(distanceBefore);
    expect(after.target_uid).toBe(uid);
    expect(after.velocity[2]).toBeLessThan(0);
    expect(state.player_states[uid]!.health).toBe(config.max_health);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a mob in attack range hits the player and respects its cooldown", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    const mob = slimeAt([0, 0, 1]);
    state.mobs[mob.mob_id] = mob;
    const damage = getMobTypeDefinition("slime").attack_damage;

    builder.updateMobs();
    builder.updateMobs(); // same tick: cooldown must block the second hit

    expect(state.player_states[uid]!.health).toBe(config.max_health - damage);
    const log = builder.drainCombatLog();
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({
      kind: "entityDamaged",
      target: { kind: "player", uid },
      source: { kind: "mob", mob_id: mob.mob_id },
    });
  });

  test("a mob with no player in aggro range wanders instead of attacking", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [1000, 0, 1000]);
    const state = builder.exportState();
    const mob = slimeAt([0, 0, 0]);
    state.mobs[mob.mob_id] = mob;

    for (let tick = 0; tick < 10; tick++) {
      builder.updateMobs();
    }

    const after = state.mobs[mob.mob_id]!;
    expect(after.target_uid).toBeUndefined();
    const distanceMoved = Math.hypot(after.position[0], after.position[2]);
    expect(distanceMoved).toBeGreaterThan(0);
    expect(state.player_states[uid]!.health).toBe(config.max_health);
    expect(builder.drainCombatLog()).toHaveLength(0);
  });

  test("mob attacks can kill a player, who is then seen as dead", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    const mob = slimeAt([0, 0, 1]);
    state.mobs[mob.mob_id] = mob;
    state.player_states[uid]!.health = 1;

    builder.updateMobs();

    expect(state.player_states[uid]!.health).toBe(0);
    expect(isPlayerAlive(state, uid)).toBeFalse();
    expect(state.player_last_death[uid]).toBe(state.server_tick);
    const { deadPlayers } = builder.gatherLivingAndDeadPlayers();
    expect(deadPlayers.has(uid)).toBeTrue();
  });
});

describe("Mana regeneration", () => {
  test("mana regenerates toward the cap", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.player_states[uid]!.mana = 0;

    builder.regenerateMana();
    expect(state.player_states[uid]!.mana).toBeCloseTo(
      MANA_REGEN_PER_SECOND / config.tickrate,
    );

    state.player_states[uid]!.mana = config.max_mana - 0.01;
    builder.regenerateMana();
    expect(state.player_states[uid]!.mana).toBe(config.max_mana);
  });
});

describe("Mob spawning", () => {
  test("at night, monsters spawn on the spawn interval in a ring around a living player, up to the cap", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.daylight_cycle = MIDNIGHT_PHASE;

    // First call only schedules the next spawn attempt
    builder.maybeSpawnMobs();
    expect(Object.keys(state.mobs)).toHaveLength(0);
    const scheduled = state.next_mob_spawn_tick;
    expect(scheduled).toBeGreaterThan(state.server_tick);

    state.server_tick = scheduled!;
    builder.maybeSpawnMobs();
    expect(Object.keys(state.mobs)).toHaveLength(1);
    const mob = Object.values(state.mobs)[0]!;
    const distance = Math.hypot(mob.position[0], mob.position[2]);
    expect(distance).toBeGreaterThanOrEqual(MOB_SPAWN_MIN_RADIUS);
    expect(distance).toBeLessThanOrEqual(MOB_SPAWN_MAX_RADIUS);
    expect(getMobTypeDefinition(mob.mob_type_id).temperament).toBe("hostile");
    expect(mob.health).toBe(
      getMobTypeDefinition(mob.mob_type_id).max_health,
    );
    expect(isValidGameState(state)).toBeTrue();

    // At the cap, spawn attempts do nothing
    for (
      let extra = Object.keys(state.mobs).length;
      extra < MAX_HOSTILE_MOBS_PER_WORLD;
      extra++
    ) {
      const filler = slimeAt([50 + extra, 0, 50]);
      state.mobs[filler.mob_id] = filler;
    }
    state.server_tick = state.next_mob_spawn_tick!;
    builder.maybeSpawnMobs();
    expect(Object.keys(state.mobs)).toHaveLength(MAX_HOSTILE_MOBS_PER_WORLD);
  });

  test("no mobs ever spawn in a no-mobs world, even with living players", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.mob_spawning = "no-mobs";

    // A standard world would schedule a spawn attempt here; a no-mobs one
    // must not even accumulate spawn debt.
    builder.maybeSpawnMobs();
    expect(state.next_mob_spawn_tick).toBeUndefined();
    state.server_tick += 100_000;
    builder.maybeSpawnMobs();
    expect(Object.keys(state.mobs)).toHaveLength(0);
    expect(state.next_mob_spawn_tick).toBeUndefined();
    expect(isValidGameState(state)).toBeTrue();
  });

  test("flipping a no-mobs world back to standard resumes spawning", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.mob_spawning = "no-mobs";
    builder.maybeSpawnMobs();
    expect(state.next_mob_spawn_tick).toBeUndefined();

    state.mob_spawning = "standard";
    builder.maybeSpawnMobs(); // schedules a fresh interval
    const scheduled = state.next_mob_spawn_tick;
    expect(scheduled).toBeGreaterThan(state.server_tick);
    state.server_tick = scheduled!;
    builder.maybeSpawnMobs();
    expect(Object.keys(state.mobs)).toHaveLength(1);
  });

  test("no mobs spawn in a world with no living players", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
      world_id: "example",
      config,
      logger,
    }) as LorahworldServerGameStateBuilder;
    const state = builder.exportState();

    builder.maybeSpawnMobs();
    expect(state.next_mob_spawn_tick).toBeUndefined();
    state.server_tick = 1000;
    builder.maybeSpawnMobs();
    expect(Object.keys(state.mobs)).toHaveLength(0);
  });
});

describe("Distant mob despawning", () => {
  const despawnTicks = secondsToTicks(
    MOB_DESPAWN_AFTER_SECONDS,
    config.tickrate,
  );

  test("a mob far from every player despawns once the timer runs out, not before", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    const mob = slimeAt([MOB_DESPAWN_DISTANCE + 1, 0, 0]);
    state.mobs[mob.mob_id] = mob;

    // First sighting only starts the clock
    builder.maybeDespawnDistantMobs();
    expect(state.mobs[mob.mob_id]).toBeDefined();
    expect(mob.far_from_players_since_tick).toBe(state.server_tick);
    expect(isValidGameState(state)).toBeTrue();

    // One tick short of the timeout the mob is still there
    state.server_tick += despawnTicks - 1;
    builder.maybeDespawnDistantMobs();
    expect(state.mobs[mob.mob_id]).toBeDefined();
    expect(builder.drainCombatLog()).toHaveLength(0);

    state.server_tick += 1;
    builder.maybeDespawnDistantMobs();
    expect(state.mobs[mob.mob_id]).toBeUndefined();
    const log = builder.drainCombatLog();
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({
      kind: "mobDespawned",
      mob_id: mob.mob_id,
      mob_type_id: "slime",
      reason: "despawned",
    });
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a mob near any player never despawns, and coming back resets the timer", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    const near = slimeAt([MOB_DESPAWN_DISTANCE - 1, 0, 0]);
    // Height never counts: a mob on a cliff over its player is still near
    const above = slimeAt([0, 100, 0]);
    const far = slimeAt([0, 0, MOB_DESPAWN_DISTANCE + 5]);
    for (const mob of [near, above, far]) {
      state.mobs[mob.mob_id] = mob;
    }

    builder.maybeDespawnDistantMobs();
    expect(near.far_from_players_since_tick).toBeUndefined();
    expect(above.far_from_players_since_tick).toBeUndefined();
    expect(far.far_from_players_since_tick).toBe(state.server_tick);

    // Halfway through the far mob's timer the player walks over to it ...
    state.server_tick += Math.floor(despawnTicks / 2);
    state.player_positions[uid]!.position = [0, 0, MOB_DESPAWN_DISTANCE];
    builder.maybeDespawnDistantMobs();
    expect(far.far_from_players_since_tick).toBeUndefined();

    // ... and walks away again: the clock restarts from scratch
    state.server_tick += 1;
    state.player_positions[uid]!.position = [0, 0, 0];
    builder.maybeDespawnDistantMobs();
    expect(far.far_from_players_since_tick).toBe(state.server_tick);
    state.server_tick += despawnTicks - 1;
    builder.maybeDespawnDistantMobs();
    expect(Object.keys(state.mobs)).toHaveLength(3);

    state.server_tick += 1;
    builder.maybeDespawnDistantMobs();
    expect(state.mobs[far.mob_id]).toBeUndefined();
    expect(state.mobs[near.mob_id]).toBeDefined();
    expect(state.mobs[above.mob_id]).toBeDefined();
    expect(builder.drainCombatLog()).toHaveLength(1);
  });

  test("a second player nearby keeps a mob alive that is far from the first", () => {
    const first = crypto.randomUUID();
    const second = crypto.randomUUID();
    const builder = builderWithPlayerAt(first, [0, 0, 0]);
    addPlayerAt(builder, second, [200, 0, 200]);
    const state = builder.exportState();
    const mob = slimeAt([195, 0, 200]);
    state.mobs[mob.mob_id] = mob;

    state.server_tick += despawnTicks * 3;
    builder.maybeDespawnDistantMobs();
    expect(mob.far_from_players_since_tick).toBeUndefined();
    state.server_tick += despawnTicks * 3;
    builder.maybeDespawnDistantMobs();
    expect(state.mobs[mob.mob_id]).toBeDefined();
  });

  test("a dead player still counts as near while they wait to respawn", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    const killer = slimeAt([0, 0, 1]);
    state.mobs[killer.mob_id] = killer;
    state.player_states[uid]!.health = 1;
    builder.updateMobs();
    expect(isPlayerAlive(state, uid)).toBeFalse();
    builder.drainCombatLog();

    state.server_tick += despawnTicks * 2;
    builder.maybeDespawnDistantMobs();
    state.server_tick += despawnTicks * 2;
    builder.maybeDespawnDistantMobs();
    expect(state.mobs[killer.mob_id]).toBeDefined();
    expect(builder.drainCombatLog()).toHaveLength(0);
  });

  test("a world with no players at all drains its mobs on the timer", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
      world_id: "example",
      config,
      logger,
    }) as LorahworldServerGameStateBuilder;
    const state = builder.exportState();
    const mobs = [slimeAt([0, 0, 0]), slimeAt([5, 0, 5])];
    for (const mob of mobs) {
      state.mobs[mob.mob_id] = mob;
    }

    builder.maybeDespawnDistantMobs();
    expect(Object.keys(state.mobs)).toHaveLength(2);
    state.server_tick += despawnTicks;
    builder.maybeDespawnDistantMobs();
    expect(Object.keys(state.mobs)).toHaveLength(0);
    const log = builder.drainCombatLog();
    expect(log).toHaveLength(2);
    expect(log.every((entry) => entry.kind === "mobDespawned" && entry.reason === "despawned")).toBeTrue();
  });

  test("a world set to never despawn keeps distant mobs, and carries no despawn clocks", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    state.mob_despawning = "never";
    const mob = slimeAt([MOB_DESPAWN_DISTANCE * 4, 0, 0]);
    state.mobs[mob.mob_id] = mob;

    builder.maybeDespawnDistantMobs();
    expect(mob.far_from_players_since_tick).toBeUndefined();
    state.server_tick += despawnTicks * 10;
    builder.maybeDespawnDistantMobs();
    expect(state.mobs[mob.mob_id]).toBeDefined();
    expect(builder.drainCombatLog()).toHaveLength(0);
    expect(isValidGameState(state)).toBeTrue();

    // A clock left over from before the world was switched is discarded, so
    // switching back to 'distant' starts the timer fresh rather than
    // culling the mob on the spot
    mob.far_from_players_since_tick = 0;
    builder.maybeDespawnDistantMobs();
    expect(mob.far_from_players_since_tick).toBeUndefined();
    state.mob_despawning = "distant";
    builder.maybeDespawnDistantMobs();
    expect(state.mobs[mob.mob_id]).toBeDefined();
    expect(mob.far_from_players_since_tick).toBe(state.server_tick);
  });

  test("a despawned mob frees its slot under the cap for the next spawn", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    for (let index = 0; index < MAX_HOSTILE_MOBS_PER_WORLD; index++) {
      const filler = slimeAt([MOB_DESPAWN_DISTANCE + 10 + index, 0, 0]);
      state.mobs[filler.mob_id] = filler;
    }
    builder.maybeSpawnMobs(); // schedules the first spawn attempt
    builder.maybeDespawnDistantMobs(); // starts every filler's timer

    state.server_tick = Math.max(
      state.next_mob_spawn_tick!,
      state.server_tick + despawnTicks,
    );
    builder.maybeDespawnDistantMobs();
    expect(Object.keys(state.mobs)).toHaveLength(0);
    builder.maybeSpawnMobs();
    expect(Object.keys(state.mobs)).toHaveLength(1);
    const spawned = Object.values(state.mobs)[0]!;
    expect(Math.hypot(spawned.position[0], spawned.position[2])).toBeLessThan(
      MOB_DESPAWN_DISTANCE,
    );
    expect(spawned.far_from_players_since_tick).toBeUndefined();
  });
});

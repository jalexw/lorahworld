// The skill trees beyond archery, end to end in the builder: binding
// learned abilities to weapons and using them (a staff's spells, a sword's
// and a battleaxe's techniques), each tree's experience source, and the passives read where
// their discipline is resolved.

import { getProjectileImpactAmount } from "@/Combat/ServerProjectileState";
import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { giveInventoryItem } from "@/tests/giveInventoryItem";
import { DefaultCharacterAppearance } from "@/player";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { CastSpellRequest } from "@/SocketEvents/CastSpellRequest";
import type { MeleeAttackRequest } from "@/SocketEvents/MeleeAttackRequest";
import type { SetItemAbilityRequest } from "@/SocketEvents/SetItemAbilityRequest";
import type { ServerMobState } from "@/Combat/ServerMobState";
import { MELEE_STRIKES } from "@/Combat/MeleeStrike";
import { getSpellDefinition, getSpellProjectile, type SpellId } from "@/Combat/Spell";
import {
  getExperienceForSkillLevel,
  type PlayerSkills,
  type SkillId,
} from "@/SkillTrees";
import {
  SPRINT_EXPERIENCE_GRANT_SECONDS,
  getSprintExperience,
} from "@/SkillTrees/skill-experience";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import { BERRIES_HEAL_AMOUNT } from "@/Inventory/item-type-registry";
import type { ClientControlsInput } from "@/ClientControlsInput";
import { SPRINT_STAMINA_BASE_MAX } from "@/Physics";
import { getPlayerMaxStamina } from "./simulation/player-stamina";
import { collectDroppedItems } from "./simulation/dropped-items";

const config = MockServerConfig;

function builderWithPlayer(uid: string): LorahworldServerGameStateBuilder {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  }) as LorahworldServerGameStateBuilder;
  addPlayer(builder, uid, [0, 0, 0]);
  return builder;
}

function addPlayer(
  builder: LorahworldServerGameStateBuilder,
  uid: string,
  position: [number, number, number],
): void {
  const join: WorldJoinRequest = {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
  };
  builder.joinGame(join);
  builder.spawnPlayerImmediate(uid);
  builder.exportState().player_positions[uid]!.position = position;
}

/** Give the player these ranks in a tree (with the levels to have earned them). */
function learn(
  state: ILorahworldServerGameState,
  uid: string,
  tree_id: keyof PlayerSkills,
  ranks: Partial<Record<SkillId, number>>,
): void {
  state.player_skills[uid] = {
    ...state.player_skills[uid],
    [tree_id]: { experience: getExperienceForSkillLevel(12), ranks },
  };
}

function hold(state: ILorahworldServerGameState, uid: string, item_type_id: ItemTypeId): void {
  giveInventoryItem(state, uid, item_type_id, 1, 0);
}

function bind(uid: string, skill_id: SkillId | null, ability_slot: number = 0): SetItemAbilityRequest {
  return {
    type: "setItemAbility",
    uid,
    inventory_slot: 0,
    ability_slot,
    skill_id,
    timestamp: 1,
  };
}

function cast(uid: string, spell_id: SpellId, yaw: number = 0, pitch: number = 0): CastSpellRequest {
  return { type: "castSpell", uid, spell_id, inventory_slot: 0, yaw, pitch, timestamp: 1 };
}

function strike(
  uid: string,
  yaw: number,
  strike_id?: MeleeAttackRequest["strike_id"],
): MeleeAttackRequest {
  return {
    type: "meleeAttack",
    uid,
    yaw,
    inventory_slot: 0,
    ...(strike_id ? { strike_id } : {}),
    timestamp: 1,
  };
}

function slimeAt(position: [number, number, number], health: number = 500): ServerMobState {
  return {
    mob_id: crypto.randomUUID(),
    mob_type_id: "slime",
    position,
    velocity: [0, 0, 0],
    health,
    facing_yaw: 0,
    wander_yaw: 0,
    next_wander_tick: 0,
  };
}

describe("Binding abilities to a weapon", () => {
  test("a learned spell binds to a staff of its school and rides on the item", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "fire_staff");
    builder.drainInventoryLog();

    // Not learned yet: refused
    builder.applySetItemAbility(bind(uid, "ember_volley"));
    expect(state.player_inventories[uid]!.slots[0]!.abilities).toBeUndefined();
    expect(builder.drainInventoryLog()).toHaveLength(0);

    learn(state, uid, "fire_magic", { kindling: 1, ember_volley: 1 });
    builder.applySetItemAbility(bind(uid, "ember_volley"));
    expect(state.player_inventories[uid]!.slots[0]!.abilities).toEqual(["ember_volley"]);
    expect(builder.drainInventoryLog()).toEqual([{ kind: "inventoryUpdated", uid }]);

    // Another school's spell never fits
    learn(state, uid, "water_magic", { tidecaller: 1, water_jet: 1 });
    builder.applySetItemAbility(bind(uid, "water_jet", 1));
    expect(state.player_inventories[uid]!.slots[0]!.abilities).toEqual(["ember_volley"]);

    // Clearing the slot
    builder.applySetItemAbility(bind(uid, null));
    expect(state.player_inventories[uid]!.slots[0]!.abilities).toBeUndefined();
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a thrown staff keeps its spells for whoever picks it up", () => {
    const uid = crypto.randomUUID();
    const friend = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "fire_staff");
    learn(state, uid, "fire_magic", { kindling: 1, ember_volley: 1 });
    builder.applySetItemAbility(bind(uid, "ember_volley"));

    builder.applyDropInventoryItem({
      type: "dropInventoryItem",
      uid,
      slot: 0,
      yaw: 0,
      timestamp: 1,
    });
    const [dropped] = Object.values(state.dropped_items);
    expect(dropped!.item.abilities).toEqual(["ember_volley"]);

    // The friend stands on it once it can be picked up (joining replaces
    // the state object, so read it afresh)
    addPlayer(builder, friend, dropped!.position);
    const joined = builder.exportState();
    joined.player_positions[uid]!.position = [50, 0, 50];
    dropped!.pickup_ready_tick = joined.server_tick;
    collectDroppedItems({
      state: joined,
      config,
      logger,
      livingPlayers: [friend],
      log: () => {},
    });
    const picked = joined.player_inventories[friend]!.slots[0];
    expect(picked!.item_type_id).toBe("fire_staff");
    expect(picked!.abilities).toEqual(["ember_volley"]);

    // ...but it is not theirs to cast until they learn it
    builder.applyCastSpell(cast(friend, "ember_volley"));
    expect(Object.keys(joined.projectiles)).toHaveLength(0);
    builder.applyCastSpell(cast(friend, "fireball"));
    expect(Object.keys(joined.projectiles)).toHaveLength(1);
  });
});

describe("Casting a staff's spells", () => {
  test("a staff casts a bound, learned spell: Ember Volley fans three small embers", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "fire_staff");
    learn(state, uid, "fire_magic", { kindling: 1, ember_volley: 1 });

    // Learned but not bound: the staff cannot cast it
    builder.applyCastSpell(cast(uid, "ember_volley"));
    expect(Object.keys(state.projectiles)).toHaveLength(0);

    builder.applySetItemAbility(bind(uid, "ember_volley"));
    builder.applyCastSpell(cast(uid, "ember_volley"));
    const embers = Object.values(state.projectiles);
    const volley = getSpellProjectile(getSpellDefinition("ember_volley"))!;
    expect(embers).toHaveLength(3);
    for (const ember of embers) {
      expect(ember.projectile_type_id).toBe("fireball");
      expect(ember.scale).toBe(volley.scale!);
      expect(ember.skill_tree_id).toBe("fire_magic");
      // Kindling rank 1: +8%
      expect(getProjectileImpactAmount(ember.impact)).toBeCloseTo(getProjectileImpactAmount(volley.impact) * 1.08);
    }
    // Fanned: three different headings
    expect(new Set(embers.map((ember) => ember.velocity[0].toFixed(3))).size).toBe(3);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a cast names a focus that can cast it, or nothing happens", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "water_staff");
    builder.applyCastSpell(cast(uid, "fireball"));
    expect(Object.keys(state.projectiles)).toHaveLength(0);
    expect(state.player_states[uid]!.mana).toBe(config.max_mana);
    builder.applyCastSpell(cast(uid, "waterball"));
    expect(Object.keys(state.projectiles)).toHaveLength(1);
  });

  test("a school's passives make its spells cheaper and quicker to recast", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "fire_staff");
    learn(state, uid, "fire_magic", { smoldering_focus: 3, quickfire: 2 });
    const fireball = getSpellDefinition("fireball");

    builder.applyCastSpell(cast(uid, "fireball"));
    expect(state.player_states[uid]!.mana).toBeCloseTo(
      config.max_mana - fireball.mana_cost * 0.76,
    );
    expect(state.player_states[uid]!.cast_ready_tick! - state.server_tick).toBe(
      Math.round(fireball.cooldown_seconds * 0.8 * config.tickrate),
    );
  });

  test("Boulder Toss arcs under its own weight", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "earth_staff");
    learn(state, uid, "earth_magic", { bedrock_might: 1, pebble_spray: 1, boulder_toss: 1 });
    builder.applySetItemAbility(bind(uid, "boulder_toss"));
    builder.applyCastSpell(cast(uid, "boulder_toss", 0, 0.4));
    const [boulder] = Object.values(state.projectiles);
    expect(boulder!.gravity).toBe(getSpellProjectile(getSpellDefinition("boulder_toss"))!.gravity!);
    expect(boulder!.scale).toBeGreaterThan(1);
  });

  test("Renewal mends over time, stacking with food, and trains life magic", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "healing_staff");
    learn(state, uid, "life_magic", { soothing_touch: 1, renewal: 1 });
    builder.applySetItemAbility(bind(uid, "renewal"));

    // Refused at full health, the mana kept
    builder.applyCastSpell(cast(uid, "renewal"));
    expect(state.player_states[uid]!.health_regen).toBeUndefined();

    state.player_states[uid]!.health = 10;
    builder.applyCastSpell(cast(uid, "renewal"));
    const regen = state.player_states[uid]!.health_regen!;
    const renewal = getSpellDefinition("renewal");
    if (renewal.effect.kind !== "self_regen") throw new Error("renewal regenerates");
    const amount = renewal.effect.heal_amount * 1.08;
    expect(regen.remaining).toBeCloseTo(amount);
    expect(state.player_skills[uid]!.life_magic!.experience).toBeCloseTo(
      getExperienceForSkillLevel(12) + amount,
    );
    for (let tick = 0; tick < renewal.effect.duration_seconds * config.tickrate + 2; tick++) {
      builder.regenerateHealth();
    }
    expect(state.player_states[uid]!.health).toBeCloseTo(Math.min(config.max_health, 10 + amount));
  });
});

describe("Sword strikes", () => {
  test("a sword slashes harder than a stick and trains swordsmanship", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "iron_sword");
    const mob = slimeAt([0, 0, 2]);
    state.mobs[mob.mob_id] = mob;

    builder.applyMeleeAttack(strike(uid, 0));
    expect(state.mobs[mob.mob_id]!.health).toBe(500 - MELEE_STRIKES.sword_slash.damage);
    expect(state.player_skills[uid]!.swordsmanship!.experience).toBe(
      MELEE_STRIKES.sword_slash.damage,
    );
  });

  test("a stick's swing trains nothing, and a swing naming no weapon is a plain one", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "tree_stick");
    const mob = slimeAt([0, 0, 2]);
    state.mobs[mob.mob_id] = mob;

    builder.applyMeleeAttack(strike(uid, 0));
    expect(state.mobs[mob.mob_id]!.health).toBe(500 - MELEE_STRIKES.swing.damage);
    expect(state.player_skills[uid]?.swordsmanship).toBeUndefined();

    state.player_states[uid]!.melee_ready_tick = 0;
    builder.applyMeleeAttack({ type: "meleeAttack", uid, yaw: 0, timestamp: 1 });
    expect(state.mobs[mob.mob_id]!.health).toBe(500 - 2 * MELEE_STRIKES.swing.damage);
  });

  test("a technique needs learning and binding; Thrust reaches past a slash", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "iron_sword");
    // Beyond a slash's reach, within a thrust's
    const far = slimeAt([0, 0, 3.8]);
    state.mobs[far.mob_id] = far;

    builder.applyMeleeAttack(strike(uid, 0, "thrust"));
    expect(state.mobs[far.mob_id]!.health).toBe(500);
    expect(state.player_states[uid]!.melee_ready_tick).toBeUndefined();

    learn(state, uid, "swordsmanship", { honed_edge: 1, thrust: 1 });
    builder.applySetItemAbility(bind(uid, "thrust"));
    builder.applyMeleeAttack(strike(uid, 0));
    expect(state.mobs[far.mob_id]!.health).toBe(500);

    state.player_states[uid]!.melee_ready_tick = 0;
    builder.applyMeleeAttack(strike(uid, 0, "thrust"));
    // Honed Edge rank 1: +10%
    expect(state.mobs[far.mob_id]!.health).toBeCloseTo(500 - MELEE_STRIKES.thrust.damage * 1.1);
    expect(state.player_states[uid]!.melee_ready_tick! - state.server_tick).toBe(
      Math.round(MELEE_STRIKES.thrust.cooldown_seconds * config.tickrate),
    );
  });

  test("Whirlwind strikes behind as well as ahead", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "iron_sword");
    learn(state, uid, "swordsmanship", { crushing_blow: 1, whirlwind: 1 });
    builder.applySetItemAbility(bind(uid, "whirlwind"));
    const ahead = slimeAt([0, 0, 2]);
    const behind = slimeAt([0, 0, -2]);
    state.mobs[ahead.mob_id] = ahead;
    state.mobs[behind.mob_id] = behind;

    builder.applyMeleeAttack(strike(uid, 0, "whirlwind"));
    expect(state.mobs[ahead.mob_id]!.health).toBe(500 - MELEE_STRIKES.whirlwind.damage);
    expect(state.mobs[behind.mob_id]!.health).toBe(500 - MELEE_STRIKES.whirlwind.damage);
  });
});

describe("Battleaxe strikes", () => {
  test("a battleaxe cleaves harder than a sword slashes and trains axemanship", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "iron_battleaxe");
    const mob = slimeAt([0, 0, 2]);
    state.mobs[mob.mob_id] = mob;

    builder.applyMeleeAttack(strike(uid, 0));
    expect(MELEE_STRIKES.cleave.damage).toBeGreaterThan(MELEE_STRIKES.sword_slash.damage);
    expect(state.mobs[mob.mob_id]!.health).toBe(500 - MELEE_STRIKES.cleave.damage);
    expect(state.player_skills[uid]!.axemanship!.experience).toBe(MELEE_STRIKES.cleave.damage);
    expect(state.player_skills[uid]?.swordsmanship).toBeUndefined();
    expect(state.player_states[uid]!.melee_ready_tick! - state.server_tick).toBe(
      Math.round(MELEE_STRIKES.cleave.cooldown_seconds * config.tickrate),
    );
  });

  test("a sword's technique cannot be made with a battleaxe, nor an axe's with a sword", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "iron_battleaxe");
    learn(state, uid, "swordsmanship", { crushing_blow: 1 });
    builder.applySetItemAbility(bind(uid, "crushing_blow"));
    expect(state.player_inventories[uid]!.slots[0]!.abilities ?? []).toEqual([]);
    const mob = slimeAt([0, 0, 2]);
    state.mobs[mob.mob_id] = mob;
    builder.applyMeleeAttack(strike(uid, 0, "crushing_blow"));
    expect(state.mobs[mob.mob_id]!.health).toBe(500);
  });

  test("Sunder lands the hardest blow once learned and bound, and Earthshaker strikes all around", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    hold(state, uid, "iron_battleaxe");
    const ahead = slimeAt([0, 0, 2]);
    const behind = slimeAt([0, 0, -2]);
    state.mobs[ahead.mob_id] = ahead;
    state.mobs[behind.mob_id] = behind;

    // Not learned yet: nothing happens
    builder.applyMeleeAttack(strike(uid, 0, "sunder"));
    expect(state.mobs[ahead.mob_id]!.health).toBe(500);

    learn(state, uid, "axemanship", { sunder: 1, earthshaker: 1 });
    builder.applySetItemAbility(bind(uid, "sunder"));
    builder.applySetItemAbility(bind(uid, "earthshaker", 1));
    builder.applyMeleeAttack(strike(uid, 0, "sunder"));
    expect(state.mobs[ahead.mob_id]!.health).toBe(500 - MELEE_STRIKES.sunder.damage);
    expect(state.mobs[behind.mob_id]!.health).toBe(500);

    state.player_states[uid]!.melee_ready_tick = 0;
    builder.applyMeleeAttack(strike(uid, 0, "earthshaker"));
    expect(state.mobs[ahead.mob_id]!.health).toBe(
      500 - MELEE_STRIKES.sunder.damage - MELEE_STRIKES.earthshaker.damage,
    );
    expect(state.mobs[behind.mob_id]!.health).toBe(500 - MELEE_STRIKES.earthshaker.damage);
  });
});

describe("The stamina tree", () => {
  function sprintInput(uid: string, sequence: number): ClientControlsInput {
    return {
      type: "input",
      moveForward: true,
      moveBackward: false,
      moveLeft: false,
      moveRight: false,
      jump: false,
      crouch: false,
      sprint: true,
      timestamp: sequence,
      uid,
      socket_id: "sock1",
      sequence,
      cameraYaw: 0,
    };
  }

  test("sprinting earns stamina experience in whole stretches", () => {
    const uid = crypto.randomUUID();
    let state = builderWithPlayer(uid).exportState();
    const ticks: number = SPRINT_EXPERIENCE_GRANT_SECONDS * config.tickrate + 4;
    let sequence = 0;
    for (let tick = 0; tick < ticks; tick++) {
      const builder = LorahworldServerGameStateBuilder.fromGameState({ state, config, logger });
      builder.queuePlayerInputs(new Map([[uid, [sprintInput(uid, sequence++), sprintInput(uid, sequence++)]]]));
      builder.updatePlayerPositions();
      state = { ...builder.exportState(), server_tick: state.server_tick + 1 };
    }
    expect(state.player_skills[uid]?.stamina?.experience).toBe(
      getSprintExperience(SPRINT_EXPERIENCE_GRANT_SECONDS),
    );
    expect(state.player_states[uid]!.sprint_training_seconds).toBeGreaterThan(0);
    expect(state.player_states[uid]!.sprint_training_seconds).toBeLessThan(
      SPRINT_EXPERIENCE_GRANT_SECONDS,
    );
  });

  test("Endurance grows the sprint pool", () => {
    const uid = crypto.randomUUID();
    const state = builderWithPlayer(uid).exportState();
    expect(getPlayerMaxStamina(state, uid)).toBe(SPRINT_STAMINA_BASE_MAX);
    learn(state, uid, "stamina", { endurance: 2 });
    expect(getPlayerMaxStamina(state, uid)).toBeCloseTo(SPRINT_STAMINA_BASE_MAX * 1.2);
  });

  test("Vigor raises maximum health the moment it is learned, and at every spawn", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    const state = builder.exportState();
    state.player_skills[uid] = { stamina: { experience: getExperienceForSkillLevel(3), ranks: {} } };

    builder.applySpendSkillPoint({
      type: "spendSkillPoint",
      uid,
      tree_id: "stamina",
      skill_id: "vigor",
      timestamp: 1,
    });
    expect(state.player_states[uid]!.max_health).toBeCloseTo(config.max_health * 1.05);
    // A player at full health stays full
    expect(state.player_states[uid]!.health).toBeCloseTo(config.max_health * 1.05);

    builder.applyResetSkillTree({ type: "resetSkillTree", uid, tree_id: "stamina", timestamp: 1 });
    expect(state.player_states[uid]!.max_health).toBe(config.max_health);
    expect(state.player_states[uid]!.health).toBe(config.max_health);

    learn(state, uid, "stamina", { vigor: 3 });
    state.player_states[uid]!.health = 0;
    builder.spawnPlayerImmediate(uid);
    expect(builder.exportState().player_states[uid]!.max_health).toBeCloseTo(
      config.max_health * 1.15,
    );
  });

  test("Hardy takes a share off every hit, and Hearty Appetite makes food go further", () => {
    const uid = crypto.randomUUID();
    const attacker = crypto.randomUUID();
    const builder = builderWithPlayer(uid);
    addPlayer(builder, attacker, [0, 0, -2]);
    const state = builder.exportState();
    learn(state, uid, "stamina", { vigor: 1, hardy: 2, hearty_appetite: 2 });
    const before: number = state.player_states[uid]!.health;

    builder.applyMeleeAttack({ type: "meleeAttack", uid: attacker, yaw: 0, timestamp: 1 });
    expect(before - state.player_states[uid]!.health).toBeCloseTo(
      MELEE_STRIKES.swing.damage * 0.9,
    );

    giveInventoryItem(state, uid, "berries", 1, 3);
    builder.applyConsumeInventoryItem({
      type: "consumeInventoryItem",
      uid,
      slot: 3,
      timestamp: 1,
    });
    expect(state.player_states[uid]!.health_regen!.remaining).toBeCloseTo(
      BERRIES_HEAL_AMOUNT * 1.5,
    );
  });
});


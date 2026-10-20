// The second wave of spells, cast in the builder: a blink through the
// world, a chain of lightning, a gust that throws mobs back, a drain that
// mends its caster, a growth spell for the fields, and a ward of flame
// that burns whatever strikes its wearer.

import { describe, expect, test } from "bun:test";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { getWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import { getSpellDefinition } from "@/Combat/Spell";
import { PLAYER_COLLISION_RADIUS } from "@/physics/collision/PlayerCollisionBody";
import { findStatusEffect, hasStatusEffect } from "@/StatusEffects";
import {
  MAGIC_TEST_CONFIG as config,
  addMagicPlayer,
  advanceTicks,
  castFromFirstSlot,
  holdFocus,
  learnSkills,
  magicBuilder,
  pitchTowardsMob,
  placeMob,
} from "@/tests/magic-test-world";

function wall(builder: ReturnType<typeof magicBuilder>, cells: BlockCellPosition[]): void {
  const state = builder.exportState();
  for (const cell of cells) {
    setWorldBlock(state.blocks, createWorldBlock("DUNGEON_WALL", cell), config.chunk_size);
  }
}

describe("Blink", () => {
  test("carries the caster nine blocks along their aim, level, and stops them", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "arcane_magic", { blink: 1 });
    holdFocus(state, uid, "mage_wand", ["blink"]);
    state.player_positions[uid]!.velocity = [3, 0, 0];
    // Aimed up the sky: the blink still goes level
    builder.applyCastSpell(castFromFirstSlot(uid, "blink", 0, 1));
    const [x, y, z] = state.player_positions[uid]!.position;
    expect(x).toBeCloseTo(0, 6);
    expect(y).toBeCloseTo(0, 6);
    expect(z).toBeCloseTo(9, 3);
    expect(state.player_positions[uid]!.velocity).toEqual([0, 0, 0]);
    const effect = builder.drainCombatLog().find((entry) => entry.kind === "spellEffect");
    expect(effect?.kind === "spellEffect" ? effect.path?.length : 0).toBe(2);
  });

  test("is stopped short by a wall, never carried through it", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "arcane_magic", { blink: 1 });
    holdFocus(state, uid, "mage_wand", ["blink"]);
    wall(builder, [-1, 0, 1].flatMap((cx) => [0, 1, 2, 3].map((cy): BlockCellPosition => [cx, cy, 4])));
    builder.applyCastSpell(castFromFirstSlot(uid, "blink"));
    const z = state.player_positions[uid]!.position[2];
    expect(z).toBeLessThanOrEqual(4 - PLAYER_COLLISION_RADIUS + 1e-6);
    expect(z).toBeGreaterThan(3);
  });
});

describe("Chain Lightning", () => {
  test("strikes the mob along the aim, then leaps on, weaker each time, to mobs in reach", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "wind_magic", { chain_lightning: 1 });
    holdFocus(state, uid, "wind_staff", ["chain_lightning"]);
    const first = placeMob(state, [0, 0, 8]);
    const second = placeMob(state, [4, 0, 9]);
    const third = placeMob(state, [7, 0, 12]);
    const far = placeMob(state, [30, 0, 30]);
    builder.applyCastSpell(castFromFirstSlot(uid, "chain_lightning", 0, pitchTowardsMob(state, uid, first)));
    expect(state.mobs[first.mob_id]!.health).toBeCloseTo(500 - 26, 6);
    expect(state.mobs[second.mob_id]!.health).toBeCloseTo(500 - 26 * 0.75, 6);
    expect(state.mobs[third.mob_id]!.health).toBeCloseTo(500 - 26 * 0.75 * 0.75, 6);
    expect(state.mobs[far.mob_id]!.health).toBe(500);
    const effect = builder.drainCombatLog().find((entry) => entry.kind === "spellEffect");
    expect(effect?.kind === "spellEffect" ? effect.path : []).toHaveLength(4);
    expect(state.player_skills[uid]!.wind_magic!.experience).toBeGreaterThan(0);
  });

  test("is refused, the mana kept, with no mob along the aim", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "wind_magic", { chain_lightning: 1 });
    holdFocus(state, uid, "wind_staff", ["chain_lightning"]);
    placeMob(state, [10, 0, -10]);
    const mana = state.player_states[uid]!.mana;
    builder.applyCastSpell(castFromFirstSlot(uid, "chain_lightning"));
    expect(state.player_states[uid]!.mana).toBe(mana);
  });

  test("does not leap through a wall", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "wind_magic", { chain_lightning: 1 });
    holdFocus(state, uid, "wind_staff", ["chain_lightning"]);
    const first = placeMob(state, [0, 0, 6]);
    const hidden = placeMob(state, [4, 0, 6]);
    wall(builder, [5, 6, 7].flatMap((cz) => [0, 1, 2].map((cy): BlockCellPosition => [2, cy, cz])));
    builder.applyCastSpell(castFromFirstSlot(uid, "chain_lightning", 0, pitchTowardsMob(state, uid, first)));
    expect(state.mobs[first.mob_id]!.health).toBeLessThan(500);
    expect(state.mobs[hidden.mob_id]!.health).toBe(500);
  });
});

describe("Repulse", () => {
  test("throws every mob round the caster back and leaves it reeling", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "wind_magic", { repulse: 1 });
    holdFocus(state, uid, "wind_staff", ["repulse"]);
    const near = placeMob(state, [0, 0, 2]);
    const side = placeMob(state, [-3, 0, 0]);
    builder.applyCastSpell(castFromFirstSlot(uid, "repulse"));
    expect(state.mobs[near.mob_id]!.position[2]).toBeCloseTo(8, 3);
    expect(state.mobs[side.mob_id]!.position[0]).toBeCloseTo(-9, 3);
    expect(state.mobs[near.mob_id]!.health).toBe(500 - 10);
    expect(hasStatusEffect(state.mobs[near.mob_id]!.status_effects, "bound")).toBe(true);
  });

  test("a mob thrown at a wall stops against it", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "wind_magic", { repulse: 1 });
    holdFocus(state, uid, "wind_staff", ["repulse"]);
    const near = placeMob(state, [0.5, 0, 2]);
    wall(builder, [-1, 0, 1, 2].flatMap((cx) => [0, 1, 2].map((cy): BlockCellPosition => [cx, cy, 4])));
    builder.applyCastSpell(castFromFirstSlot(uid, "repulse"));
    expect(state.mobs[near.mob_id]!.position[2]).toBeLessThan(4);
  });
});

describe("Life Drain", () => {
  test("wounds the mob it strikes and mends its caster by half, training life magic by the healing", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "life_magic", { life_drain: 1 });
    holdFocus(state, uid, "healing_staff", ["life_drain"]);
    state.player_states[uid]!.health = 50;
    const mob = placeMob(state, [0, 0, 5]);
    const experience = state.player_skills[uid]!.life_magic!.experience;
    builder.applyCastSpell(castFromFirstSlot(uid, "life_drain", 0, pitchTowardsMob(state, uid, mob)));
    for (let i = 0; i < 20 && Object.keys(state.projectiles).length > 0; i++) {
      builder.updateProjectiles();
      advanceTicks(builder, 1);
    }
    expect(state.mobs[mob.mob_id]!.health).toBe(500 - 18);
    expect(state.player_states[uid]!.health).toBe(50 + 9);
    expect(state.player_skills[uid]!.life_magic!.experience).toBe(experience + 9);
  });
});

describe("Verdant Growth", () => {
  test("grows every crop in reach a stage, and is refused with nothing growing", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "life_magic", { verdant_growth: 1 });
    holdFocus(state, uid, "healing_staff", ["verdant_growth"]);
    const mana = state.player_states[uid]!.mana;
    builder.applyCastSpell(castFromFirstSlot(uid, "verdant_growth"));
    expect(state.player_states[uid]!.mana).toBe(mana);

    for (const cell of [[2, 0, 0], [3, 0, 1], [20, 0, 0]] as BlockCellPosition[]) {
      setWorldBlock(state.blocks, createWorldBlock("WHEAT", cell), config.chunk_size);
    }
    builder.drainBlockEdits();
    builder.applyCastSpell(castFromFirstSlot(uid, "verdant_growth"));
    expect(state.player_states[uid]!.mana).toBe(mana - getSpellDefinition("verdant_growth").mana_cost);
    expect(getWorldBlock(state.blocks, [2, 0, 0])?.growth_stage).toBe(1);
    expect(getWorldBlock(state.blocks, [3, 0, 1])?.growth_stage).toBe(1);
    expect(getWorldBlock(state.blocks, [20, 0, 0])?.growth_stage).toBe(0);
    expect(builder.drainBlockEdits()).toHaveLength(2);
  });
});

describe("Flame Ward", () => {
  test("burns a mob that strikes its wearer in melee, credited to the caster", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "fire_magic", { inner_fire: 1, flame_ward: 1 });
    holdFocus(state, uid, "ember_wand", ["flame_ward"]);
    builder.applyCastSpell(castFromFirstSlot(uid, "flame_ward"));
    const ward = findStatusEffect(state.player_states[uid]!.status_effects, "flame_ward");
    expect(ward).toMatchObject({ magnitude: 8, skill_tree_id: "fire_magic" });

    const slime = placeMob(state, [0, 0, 1]);
    slime.next_attack_tick = 0;
    const experience = state.player_skills[uid]!.fire_magic!.experience;
    builder.updateMobs();
    expect(state.player_states[uid]!.health).toBeLessThan(config.max_health);
    expect(state.mobs[slime.mob_id]!.health).toBe(500 - 8);
    expect(hasStatusEffect(state.mobs[slime.mob_id]!.status_effects, "burning")).toBe(true);
    expect(state.player_skills[uid]!.fire_magic!.experience).toBe(experience + 8);
  });

  test("a ranged mob's projectile does not set the ward off", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    state.player_states[uid]!.status_effects = [
      { effect_id: "flame_ward", expires_tick: state.server_tick + 400, magnitude: 8 },
    ];
    const wizard = placeMob(state, [0, 0, 8], "evil_wizard");
    wizard.next_attack_tick = 0;
    builder.updateMobs();
    expect(state.mobs[wizard.mob_id]!.health).toBe(500);
    expect(Object.keys(state.projectiles)).toHaveLength(1);
  });
});

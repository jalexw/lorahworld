// The new kinds of spell, cast in the builder: buffs on the caster and on
// their party, spells with a recast of their own, wands, strikes that land
// round a point, projectiles that buff an ally or lay debuffs on a mob, and
// a party heal.

import { describe, expect, test } from "bun:test";
import { getProjectileImpactAmount } from "@/Combat/ServerProjectileState";
import { getSpellDefinition } from "@/Combat/Spell";
import { secondsToTicks } from "@/Combat/combat-constants";
import { WAND_SPELL_FOCUS } from "@/Inventory/item-spell-focus";
import { getStatusEffectMagnitude, hasStatusEffect, findStatusEffect } from "@/StatusEffects";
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
import isValidGameState from "./is-valid-game-state";
import { setPlayerParty } from "./simulation/parties";

const ticks = (seconds: number): number => secondsToTicks(seconds, config.tickrate);
const PARTY = "8a1d4f3e-2b6c-4d7e-9f80-1a2b3c4d5e6f";

describe("buffs on the caster", () => {
  test("Defensive Magic raises a barrier on its caster, with a recast of its own that other spells do not wait on", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    holdFocus(state, uid, "mage_wand");
    const tick = state.server_tick;

    builder.applyCastSpell(castFromFirstSlot(uid, "defensive_magic"));
    const player = state.player_states[uid]!;
    const barrier = findStatusEffect(player.status_effects, "barrier")!;
    expect(barrier).toMatchObject({ magnitude: 40, expires_tick: tick + ticks(10) });
    // Through a wand: the shared cooldown and the recast both 30% shorter
    expect(player.cast_ready_tick).toBe(tick + ticks(0.5 * WAND_SPELL_FOCUS.cooldown_multiplier));
    expect(player.spell_recast_ticks?.defensive_magic).toBe(
      tick + ticks(12 * WAND_SPELL_FOCUS.cooldown_multiplier),
    );
    expect(builder.drainCombatLog()).toContainEqual(
      expect.objectContaining({ kind: "spellEffect", spell_id: "defensive_magic", radius: 0 }),
    );

    // Past the shared cooldown: Zoltraak flies, Defensive Magic waits on its recast
    advanceTicks(builder, ticks(1));
    const mana = player.mana;
    builder.applyCastSpell(castFromFirstSlot(uid, "defensive_magic"));
    expect(player.mana).toBe(mana);
    builder.applyCastSpell(castFromFirstSlot(uid, "zoltraak"));
    expect(Object.values(state.projectiles)).toHaveLength(1);
    expect(isValidGameState(state)).toBe(true);
  });

  test("a wand casts its school's spells quicker but softer than a staff", () => {
    const builder = magicBuilder();
    const wandUser = addMagicPlayer(builder);
    const staffUser = addMagicPlayer(builder, [10, 0, 0]);
    const state = builder.exportState();
    holdFocus(state, wandUser, "ember_wand");
    holdFocus(state, staffUser, "fire_staff");
    builder.applyCastSpell(castFromFirstSlot(wandUser, "fireball"));
    builder.applyCastSpell(castFromFirstSlot(staffUser, "fireball"));
    const [fromWand, fromStaff] = [wandUser, staffUser].map(
      (uid) => Object.values(state.projectiles).find((p) => p.owner.kind === "player" && p.owner.uid === uid)!,
    );
    expect(getProjectileImpactAmount(fromWand!.impact)).toBeCloseTo(
      getProjectileImpactAmount(fromStaff!.impact) * WAND_SPELL_FOCUS.power_multiplier,
      9,
    );
    const wandCooldown = state.player_states[wandUser]!.cast_ready_tick! - state.server_tick;
    const staffCooldown = state.player_states[staffUser]!.cast_ready_tick! - state.server_tick;
    expect(wandCooldown).toBeLessThan(staffCooldown);
  });

  test("a buff trains its school by the seconds it lays, and is stretched by the school's duration skills", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "enchantment", { haste: 1, lasting_enchantments: 2 });
    holdFocus(state, uid, "enchanter_wand", ["haste"]);
    const before = state.player_skills[uid]!.enchantment!.experience;
    builder.applyCastSpell(castFromFirstSlot(uid, "haste"));
    const haste = findStatusEffect(state.player_states[uid]!.status_effects, "haste")!;
    // Lasting Enchantments rank 2: 30% longer
    expect(haste.expires_tick - state.server_tick).toBe(ticks(15 * 1.3));
    expect(state.player_skills[uid]!.enchantment!.experience - before).toBeCloseTo(15 * 1.3 * 0.5, 6);
  });
});

describe("auras", () => {
  test("Water Walking reaches the caster and their party close by, and no one farther or outside it", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const near = addMagicPlayer(builder, [4, 0, 0]);
    const stranger = addMagicPlayer(builder, [0, 0, 4]);
    const far = addMagicPlayer(builder, [20, 0, 0]);
    const state = builder.exportState();
    for (const member of [uid, near, far]) {
      setPlayerParty(state, member, PARTY);
    }
    learnSkills(state, uid, "water_magic", { water_walking: 1 });
    holdFocus(state, uid, "water_staff", ["water_walking"]);
    builder.applyCastSpell(castFromFirstSlot(uid, "water_walking"));
    expect(hasStatusEffect(state.player_states[uid]!.status_effects, "water_walking")).toBe(true);
    expect(hasStatusEffect(state.player_states[near]!.status_effects, "water_walking")).toBe(true);
    expect(state.player_states[stranger]!.status_effects).toBeUndefined();
    expect(state.player_states[far]!.status_effects).toBeUndefined();
    const effect = builder.drainCombatLog().find((entry) => entry.kind === "spellEffect")!;
    expect(effect).toMatchObject({ spell_id: "water_walking", radius: 6 });
    expect(effect.kind === "spellEffect" ? effect.targets : []).toHaveLength(2);
  });

  test("an aura cast outside any party reaches its caster alone", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const near = addMagicPlayer(builder, [4, 0, 0]);
    const state = builder.exportState();
    learnSkills(state, uid, "water_magic", { water_walking: 1 });
    holdFocus(state, uid, "water_staff", ["water_walking"]);
    builder.applyCastSpell(castFromFirstSlot(uid, "water_walking"));
    expect(hasStatusEffect(state.player_states[uid]!.status_effects, "water_walking")).toBe(true);
    expect(state.player_states[near]!.status_effects).toBeUndefined();
  });

  test("Sanctuary is refused with nobody hurt in reach, and mends the hurt party over time", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const ally = addMagicPlayer(builder, [3, 0, 0]);
    const stranger = addMagicPlayer(builder, [0, 0, 3]);
    const state = builder.exportState();
    setPlayerParty(state, uid, PARTY);
    setPlayerParty(state, ally, PARTY);
    // A stranger's wounds are not the party's: nobody in reach is hurt
    state.player_states[stranger]!.health = 50;
    learnSkills(state, uid, "life_magic", { sanctuary: 1 });
    holdFocus(state, uid, "healing_staff", ["sanctuary"]);
    const mana = state.player_states[uid]!.mana;
    builder.applyCastSpell(castFromFirstSlot(uid, "sanctuary"));
    expect(state.player_states[uid]!.mana).toBe(mana);

    state.player_states[ally]!.health = 50;
    builder.applyCastSpell(castFromFirstSlot(uid, "sanctuary"));
    expect(state.player_states[uid]!.mana).toBe(mana - getSpellDefinition("sanctuary").mana_cost);
    expect(state.player_states[ally]!.health_regen?.remaining).toBeCloseTo(60, 6);
    expect(state.player_states[uid]!.health_regen?.remaining).toBeCloseTo(60, 6);
    expect(state.player_states[stranger]!.health_regen).toBeUndefined();
  });
});

describe("strikes round a point", () => {
  test("a Frost Nova wounds and chills every mob round its caster, and never a player", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const ally = addMagicPlayer(builder, [1, 0, 1]);
    const state = builder.exportState();
    holdFocus(state, uid, "frost_wand");
    const close = placeMob(state, [2, 0, 0]);
    const edge = placeMob(state, [0, 0, 4]);
    const out = placeMob(state, [0, 0, 9]);
    builder.applyCastSpell(castFromFirstSlot(uid, "frost_nova"));
    const damage = 12 * WAND_SPELL_FOCUS.power_multiplier;
    expect(state.mobs[close.mob_id]!.health).toBeCloseTo(500 - damage, 6);
    expect(state.mobs[edge.mob_id]!.health).toBeCloseTo(500 - damage, 6);
    expect(state.mobs[out.mob_id]!.health).toBe(500);
    expect(hasStatusEffect(state.mobs[close.mob_id]!.status_effects, "chilled")).toBe(true);
    expect(state.mobs[out.mob_id]!.status_effects).toBeUndefined();
    expect(state.player_states[ally]!.health).toBe(config.max_health);
    expect(state.player_skills[uid]?.frost_magic?.experience).toBeGreaterThan(0);
  });

  test("Hellfire lands where the caster aims — on the first mob in its way — and leaves the survivors burning", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "fire_magic", { hellfire: 1 });
    holdFocus(state, uid, "fire_staff", ["hellfire"]);
    const target = placeMob(state, [0, 0, 12]);
    const beside = placeMob(state, [2, 0, 12]);
    const behind = placeMob(state, [0, 0, 20]);
    builder.applyCastSpell(castFromFirstSlot(uid, "hellfire", 0, pitchTowardsMob(state, uid, target)));
    expect(state.mobs[target.mob_id]!.health).toBe(500 - 55);
    expect(state.mobs[beside.mob_id]!.health).toBe(500 - 55);
    expect(state.mobs[behind.mob_id]!.health).toBe(500);
    const burn = findStatusEffect(state.mobs[target.mob_id]!.status_effects, "burning")!;
    expect(burn).toMatchObject({ magnitude: 6, source: { kind: "player", uid }, skill_tree_id: "fire_magic" });

    // The burn bites twice a second on both survivors, credited to the caster
    const experience = state.player_skills[uid]!.fire_magic!.experience;
    state.server_tick = Math.ceil(state.server_tick / ticks(0.5)) * ticks(0.5);
    builder.advanceStatusEffects();
    expect(state.mobs[target.mob_id]!.health).toBe(500 - 55 - 3);
    expect(state.player_skills[uid]!.fire_magic!.experience).toBe(experience + 2 * 3);
  });
});

describe("projectiles that lay effects", () => {
  test("a Boon flies through a mob to quicken the ally behind it, training enchantment", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const ally = addMagicPlayer(builder, [0, 0, 6]);
    const state = builder.exportState();
    holdFocus(state, uid, "enchanter_wand");
    const between = placeMob(state, [0, 0, 3]);
    builder.applyCastSpell(castFromFirstSlot(uid, "boon"));
    for (let i = 0; i < 20 && Object.keys(state.projectiles).length > 0; i++) {
      builder.updateProjectiles();
      advanceTicks(builder, 1);
    }
    expect(state.mobs[between.mob_id]!.health).toBe(500);
    expect(getStatusEffectMagnitude(state.player_states[ally]!.status_effects, "haste")).toBe(0.3);
    expect(state.player_skills[uid]?.enchantment?.experience).toBeCloseTo(12 * 0.5, 6);
  });

  test("an ice shard chills the mob it strikes; a glacial prison binds it", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "frost_magic", { glacial_prison: 1 });
    holdFocus(state, uid, "frost_wand", ["glacial_prison"]);
    const mob = placeMob(state, [0, 0, 5]);
    const fly = (): void => {
      for (let i = 0; i < 20 && Object.keys(state.projectiles).length > 0; i++) {
        builder.updateProjectiles();
        advanceTicks(builder, 1);
      }
    };
    builder.applyCastSpell(castFromFirstSlot(uid, "ice_shard", 0, pitchTowardsMob(state, uid, mob)));
    fly();
    expect(hasStatusEffect(state.mobs[mob.mob_id]!.status_effects, "chilled")).toBe(true);
    advanceTicks(builder, ticks(2));
    builder.applyCastSpell(castFromFirstSlot(uid, "glacial_prison", 0, pitchTowardsMob(state, uid, mob)));
    fly();
    expect(hasStatusEffect(state.mobs[mob.mob_id]!.status_effects, "bound")).toBe(true);
  });
});

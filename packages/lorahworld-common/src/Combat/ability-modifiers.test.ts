import { describe, expect, test } from "bun:test";
import { getExperienceForSkillLevel, type PlayerSkills } from "@/SkillTrees";
import { getSpellDefinition } from "./Spell";
import {
  MIN_SPELL_COOLDOWN_MULTIPLIER,
  MIN_SPELL_MANA_COST_MULTIPLIER,
  NEUTRAL_SPELL_MODIFIERS,
  getSpellCooldownSeconds,
  getSpellManaCost,
  resolveSpellModifiers,
  spellModifiersFromTotals,
} from "./spell-modifiers";
import { MIN_MELEE_COOLDOWN_MULTIPLIER, resolveMeleeStrike } from "./melee-modifiers";
import { MELEE_STRIKES, listMeleeStrikeDefinitions } from "./MeleeStrike";
import { getFanYawOffsets } from "./combat-math";
import { createEmptySkillModifierTotals } from "@/SkillTrees/skill-modifiers";

const FIRE_TUNED: PlayerSkills = {
  fire_magic: {
    experience: getExperienceForSkillLevel(10),
    ranks: { kindling: 3, smoldering_focus: 3, quickfire: 2 },
  },
};

describe("Spell modifiers", () => {
  test("nothing learned leaves every spell as the registry has it", () => {
    const fireball = getSpellDefinition("fireball");
    expect(resolveSpellModifiers({}, fireball)).toEqual(NEUTRAL_SPELL_MODIFIERS);
    expect(getSpellManaCost(fireball, null)).toBe(fireball.mana_cost);
    expect(getSpellCooldownSeconds(fireball, null)).toBe(fireball.cooldown_seconds);
  });

  test("a school's skills tune its own spells and no other school's", () => {
    const fireball = getSpellDefinition("fireball");
    const waterball = getSpellDefinition("waterball");
    const fire = resolveSpellModifiers(FIRE_TUNED, fireball);
    expect(fire.damage_multiplier).toBeCloseTo(1.24);
    expect(fire.mana_cost_multiplier).toBeCloseTo(0.76);
    expect(fire.cooldown_multiplier).toBeCloseTo(0.8);
    expect(getSpellManaCost(fireball, FIRE_TUNED)).toBeCloseTo(fireball.mana_cost * 0.76);
    expect(resolveSpellModifiers(FIRE_TUNED, waterball)).toEqual(NEUTRAL_SPELL_MODIFIERS);
  });

  test("however many skills stack, a spell still costs and waits a floor", () => {
    const totals = {
      ...createEmptySkillModifierTotals(),
      spell_mana_cost: 5,
      spell_cooldown: 5,
    };
    const modifiers = spellModifiersFromTotals(totals);
    expect(modifiers.mana_cost_multiplier).toBe(MIN_SPELL_MANA_COST_MULTIPLIER);
    expect(modifiers.cooldown_multiplier).toBe(MIN_SPELL_COOLDOWN_MULTIPLIER);
  });
});

describe("Melee strikes", () => {
  test("every strike is keyed by its id and has sane numbers", () => {
    for (const strike of listMeleeStrikeDefinitions()) {
      expect(MELEE_STRIKES[strike.strike_id]).toBe(strike);
      expect(strike.damage).toBeGreaterThan(0);
      expect(strike.range).toBeGreaterThan(0);
      expect(strike.arc_radians).toBeGreaterThan(0);
      expect(strike.arc_radians).toBeLessThanOrEqual(2 * Math.PI);
      expect(strike.cooldown_seconds).toBeGreaterThan(0);
      expect(strike.icon_path.startsWith("/strikes/")).toBeTrue();
    }
  });

  test("a plain swing is never tuned by skills", () => {
    const swordsman: PlayerSkills = {
      swordsmanship: { experience: 5000, ranks: { honed_edge: 3, swift_blade: 3, footwork: 2 } },
    };
    const swing = resolveMeleeStrike("swing", swordsman);
    expect(swing.damage).toBe(MELEE_STRIKES.swing.damage);
    expect(swing.range).toBe(MELEE_STRIKES.swing.range);
    expect(swing.cooldown_seconds).toBe(MELEE_STRIKES.swing.cooldown_seconds);
  });

  test("swordsmanship's passives tune every sword strike", () => {
    const swordsman: PlayerSkills = {
      swordsmanship: { experience: 5000, ranks: { honed_edge: 3, swift_blade: 3, footwork: 2 } },
    };
    const slash = resolveMeleeStrike("sword_slash", swordsman);
    expect(slash.damage).toBeCloseTo(MELEE_STRIKES.sword_slash.damage * 1.3);
    expect(slash.range).toBeCloseTo(MELEE_STRIKES.sword_slash.range * 1.2);
    expect(slash.cooldown_seconds).toBeCloseTo(MELEE_STRIKES.sword_slash.cooldown_seconds * 0.76);
    const thrust = resolveMeleeStrike("thrust", swordsman);
    expect(thrust.damage).toBeCloseTo(MELEE_STRIKES.thrust.damage * 1.3);
    // Ranks past a skill's cap count for nothing, and the cooldown has a floor
    expect(
      resolveMeleeStrike("whirlwind", {
        swordsmanship: { experience: 0, ranks: { swift_blade: 50 } },
      }).cooldown_seconds,
    ).toBeCloseTo(MELEE_STRIKES.whirlwind.cooldown_seconds * 0.76);
    expect(MIN_MELEE_COOLDOWN_MULTIPLIER).toBeLessThan(0.76);
  });
});

describe("Spell fans", () => {
  test("a fan spreads its projectiles evenly across the spread, centred on the aim", () => {
    expect(getFanYawOffsets(1, 0.5)).toEqual([0]);
    expect(getFanYawOffsets(3, 0)).toEqual([0, 0, 0]);
    const offsets = getFanYawOffsets(3, 0.6);
    expect(offsets[0]).toBeCloseTo(-0.3);
    expect(offsets[1]).toBeCloseTo(0);
    expect(offsets[2]).toBeCloseTo(0.3);
    const five = getFanYawOffsets(5, 1);
    expect(five).toHaveLength(5);
    expect(five[0]! + five[4]!).toBeCloseTo(0);
    expect(five[4]! - five[0]!).toBeCloseTo(1);
  });
});

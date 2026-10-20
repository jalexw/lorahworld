import { describe, expect, test } from "bun:test";
import { getSpellDefinition, spellIds, type SpellId } from "@lorahworld/common/Combat";
import { getSoundEffectDefinition } from "@/game/audio/sound-effects";
import {
  FALLBACK_SPELL_PALETTE,
  SCHOOL_PALETTES,
  SPELL_VISUAL_OVERRIDES,
  getSchoolPalette,
  getSpellVisualStyle,
  getSpellVisualStyleAs,
  SPELL_VISUAL_KIND_DEFAULTS,
  spellVisualKinds,
} from "./spell-effect-visuals";

const NON_PROJECTILE_SPELLS: readonly SpellId[] = spellIds.filter(
  (spell_id) => getSpellDefinition(spell_id).effect.kind !== "projectile",
);

describe("spell effect visuals", () => {
  test("every great strike has a look of its own", () => {
    expect(getSpellVisualStyle("judradjim").kind).toBe("lightning");
    expect(getSpellVisualStyle("hellfire").kind).toBe("flame_eruption");
    expect(getSpellVisualStyle("maelstrom").kind).toBe("whirlpool");
    expect(getSpellVisualStyle("waldgose").kind).toBe("tornado");
    expect(getSpellVisualStyle("earthquake").kind).toBe("shockwave");
    expect(getSpellVisualStyle("frost_nova").kind).toBe("frost_ring");
    expect(getSpellVisualStyle("blizzard").kind).toBe("snowfall");
    // Every overridden spell is a strike that exists
    for (const spell_id of Object.keys(SPELL_VISUAL_OVERRIDES) as SpellId[]) {
      expect(getSpellDefinition(spell_id).effect.kind).toBe("area_strike");
    }
  });

  test("buffs sparkle on the caster and auras ring out, in their school's colors", () => {
    for (const spell_id of ["inner_fire", "stoneskin", "defensive_magic", "mana_concealment", "lumen", "haste", "feather_step"] as const) {
      const style = getSpellVisualStyle(spell_id);
      expect(style.kind).toBe("sparkle");
      expect(style.marks_targets).toBe(false);
      expect(style.color).toBe(getSchoolPalette(getSpellDefinition(spell_id).skill_tree_id).color);
    }
    for (const spell_id of ["water_walking", "clarity", "aegis", "wayfarers_blessing", "sanctuary"] as const) {
      const style = getSpellVisualStyle(spell_id);
      expect(style.kind).toBe("aura_ring");
      expect(style.marks_targets).toBe(true);
    }
    expect(getSpellVisualStyle("inner_fire").color).toBe(SCHOOL_PALETTES.fire_magic!.color);
    expect(getSpellVisualStyle("sanctuary").color).toBe(SCHOOL_PALETTES.life_magic!.color);
    // Judradjim's bolt keeps its own white-violet rather than the school's
    expect(getSpellVisualStyle("judradjim").color).not.toBe(SCHOOL_PALETTES.arcane_magic!.color);
  });

  test("every spell that can play an effect resolves a well-formed look", () => {
    for (const spell_id of NON_PROJECTILE_SPELLS) {
      const style = getSpellVisualStyle(spell_id);
      expect(spellVisualKinds).toContain(style.kind);
      expect(style.duration_ms).toBeGreaterThan(0);
      expect(style.duration_ms).toBeLessThanOrEqual(2000);
      expect(style.light_intensity).toBeGreaterThanOrEqual(0);
      expect(style.color).toMatch(/^#[0-9a-f]{6}$/);
      expect(style.accent_color).toMatch(/^#[0-9a-f]{6}$/);
      if (style.sound) {
        expect(getSoundEffectDefinition(style.sound).layers.length).toBeGreaterThan(0);
      }
    }
  });

  test("the travelling spells play their own visuals, in their school's colors", () => {
    expect(getSpellVisualStyle("chain_lightning").kind).toBe("chain_bolt");
    expect(getSpellVisualStyle("chain_lightning").sound).toBe("chain_zap");
    expect(getSpellVisualStyle("blink").kind).toBe("blink");
    expect(getSpellVisualStyle("blink").color).toBe(SCHOOL_PALETTES.arcane_magic!.color);
    // Verdant Growth rings out over the crops it grows; Repulse is a quick gust
    expect(getSpellVisualStyle("verdant_growth").kind).toBe("aura_ring");
    expect(getSpellVisualStyle("verdant_growth").marks_targets).toBe(false);
    expect(getSpellVisualStyle("repulse").sound).toBe("vortex_swirl");
    expect(getSpellVisualStyle("repulse").duration_ms).toBeLessThan(
      SPELL_VISUAL_KIND_DEFAULTS.aura_ring.duration_ms,
    );
  });

  test("every magic school has a palette; anything else falls back", () => {
    const schools = new Set(spellIds.map((spell_id) => getSpellDefinition(spell_id).skill_tree_id));
    for (const school of schools) {
      expect(SCHOOL_PALETTES[school]).toBeDefined();
    }
    expect(getSchoolPalette("archery")).toEqual(FALLBACK_SPELL_PALETTE);
  });
});

describe("a spell's look played as another kind", () => {
  test("keeps the spell's colors with that kind's timing", () => {
    const own = getSpellVisualStyle("clarity");
    expect(getSpellVisualStyleAs("clarity", "aura_ring")).toEqual(own);
    const sparkle = getSpellVisualStyleAs("clarity", "sparkle");
    expect(sparkle.kind).toBe("sparkle");
    expect(sparkle.color).toBe(own.color);
    expect(sparkle.duration_ms).toBe(SPELL_VISUAL_KIND_DEFAULTS.sparkle.duration_ms);
  });
});

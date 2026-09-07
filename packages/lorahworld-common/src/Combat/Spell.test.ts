import { describe, expect, test } from "bun:test";
import {
  SPELLS,
  getSpellDefinition,
  isSpellId,
  listSpellDefinitions,
  spellIds,
  type SpellDefinition,
} from "./Spell";
import { projectileTypeIds } from "./ServerProjectileState";
import { isPlayerStatId } from "@/PlayerStats/PlayerStatId";

describe("Spell registry", () => {
  test("every registered spell is keyed by its own id", () => {
    for (const spell_id of spellIds) {
      expect(SPELLS[spell_id]!.spell_id).toBe(spell_id);
    }
  });

  test("listSpellDefinitions returns one definition per spell id", () => {
    const definitions: readonly SpellDefinition[] = listSpellDefinitions();
    expect(definitions).toHaveLength(spellIds.length);
    expect(definitions.map((definition) => definition.spell_id).sort()).toEqual(
      [...spellIds].sort(),
    );
  });

  test("every spell has a sane cost, cooldown, and projectile", () => {
    for (const definition of listSpellDefinitions()) {
      expect(definition.mana_cost).toBeGreaterThanOrEqual(0);
      expect(definition.cooldown_seconds).toBeGreaterThan(0);
      expect(definition.display_name.length).toBeGreaterThan(0);
      expect(definition.icon_path.startsWith("/")).toBe(true);
      expect(isPlayerStatId(definition.governing_stat)).toBeTrue();

      const { projectile } = definition;
      expect(projectileTypeIds).toContain(projectile.projectile_type_id);
      expect(projectile.damage).toBeGreaterThan(0);
      expect(projectile.speed).toBeGreaterThan(0);
      expect(projectile.lifetime_seconds).toBeGreaterThan(0);
      expect(projectile.hit_radius).toBeGreaterThan(0);
    }
  });

  test("isSpellId accepts registered ids and rejects anything else", () => {
    expect(isSpellId("fireball")).toBeTrue();
    expect(isSpellId("waterball")).toBeTrue();
    expect(isSpellId("wind_gust")).toBeTrue();
    expect(isSpellId("rock_blast")).toBeTrue();
    expect(isSpellId("frostbolt")).toBeFalse();
    expect(isSpellId("")).toBeFalse();
    expect(isSpellId(null)).toBeFalse();
    expect(isSpellId(42)).toBeFalse();
  });

  test("every elemental spell is governed by its own magic stat", () => {
    expect(getSpellDefinition("fireball").governing_stat).toBe("fire_magic");
    expect(getSpellDefinition("waterball").governing_stat).toBe("water_magic");
    expect(getSpellDefinition("wind_gust").governing_stat).toBe("wind_magic");
    expect(getSpellDefinition("rock_blast").governing_stat).toBe("earth_magic");
    expect(getSpellDefinition("waterball").projectile.projectile_type_id).toBe(
      "waterball",
    );
    expect(getSpellDefinition("wind_gust").projectile.projectile_type_id).toBe(
      "wind_gust",
    );
    expect(getSpellDefinition("rock_blast").projectile.projectile_type_id).toBe(
      "rock_blast",
    );
  });

  test("every projectile type is launched by exactly one spell", () => {
    for (const projectile_type_id of projectileTypeIds) {
      const launchers = listSpellDefinitions().filter(
        (spell) => spell.projectile.projectile_type_id === projectile_type_id,
      );
      expect(launchers).toHaveLength(1);
    }
  });

  test("getSpellDefinition throws for an unregistered spell", () => {
    expect(() => getSpellDefinition("fireball")).not.toThrow();
    expect(() =>
      // Casting through unknown mimics an unvalidated id reaching the lookup
      getSpellDefinition("frostbolt" as unknown as (typeof spellIds)[number]),
    ).toThrow();
  });
});

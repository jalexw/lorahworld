import { describe, expect, test } from "bun:test";
import {
  SPELLS,
  getSpellDefinition,
  getSpellProjectile,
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

  test("every spell has a sane cost, cooldown, and effect", () => {
    for (const definition of listSpellDefinitions()) {
      expect(definition.mana_cost).toBeGreaterThanOrEqual(0);
      expect(definition.cooldown_seconds).toBeGreaterThan(0);
      expect(definition.display_name.length).toBeGreaterThan(0);
      expect(definition.icon_path.startsWith("/")).toBe(true);
      expect(isPlayerStatId(definition.governing_stat)).toBeTrue();

      const { effect } = definition;
      switch (effect.kind) {
        case "projectile":
          expect(projectileTypeIds).toContain(effect.projectile_type_id);
          expect(effect.impact.amount).toBeGreaterThan(0);
          expect(effect.speed).toBeGreaterThan(0);
          expect(effect.lifetime_seconds).toBeGreaterThan(0);
          expect(effect.hit_radius).toBeGreaterThan(0);
          break;
        case "self_heal":
          expect(effect.heal_amount).toBeGreaterThan(0);
          break;
        default: {
          const _exhaustive: never = effect;
          throw new Error(`Unknown spell effect ${String(_exhaustive)}`);
        }
      }
    }
  });

  test("isSpellId accepts registered ids and rejects anything else", () => {
    expect(isSpellId("fireball")).toBeTrue();
    expect(isSpellId("waterball")).toBeTrue();
    expect(isSpellId("wind_gust")).toBeTrue();
    expect(isSpellId("rock_blast")).toBeTrue();
    expect(isSpellId("healing_orb")).toBeTrue();
    expect(isSpellId("mend")).toBeTrue();
    expect(isSpellId("frostbolt")).toBeFalse();
    expect(isSpellId("")).toBeFalse();
    expect(isSpellId(null)).toBeFalse();
    expect(isSpellId(42)).toBeFalse();
  });

  test("every elemental spell is governed by its own magic stat and wounds on impact", () => {
    for (const [spell_id, stat_id] of [
      ["fireball", "fire_magic"],
      ["waterball", "water_magic"],
      ["wind_gust", "wind_magic"],
      ["rock_blast", "earth_magic"],
    ] as const) {
      const spell = getSpellDefinition(spell_id);
      expect(spell.governing_stat).toBe(stat_id);
      const projectile = getSpellProjectile(spell);
      expect(projectile).not.toBeNull();
      expect(projectile!.projectile_type_id).toBe(spell_id);
      expect(projectile!.impact.kind).toBe("damage");
    }
  });

  test("the life spells are governed by Life Magic: the orb heals on impact, the mend heals the caster", () => {
    const orb = getSpellDefinition("healing_orb");
    expect(orb.governing_stat).toBe("life_magic");
    expect(orb.effect).toMatchObject({
      kind: "projectile",
      projectile_type_id: "healing_orb",
      impact: { kind: "heal" },
    });

    const mend = getSpellDefinition("mend");
    expect(mend.governing_stat).toBe("life_magic");
    expect(mend.effect.kind).toBe("self_heal");
    expect(getSpellProjectile(mend)).toBeNull();
  });

  test("every projectile type but the arrow is launched by exactly one spell", () => {
    // Arrows are loosed by bows (see @/Archery), never cast
    for (const projectile_type_id of projectileTypeIds.filter(
      (id) => id !== "arrow",
    )) {
      const launchers = listSpellDefinitions().filter(
        (spell) =>
          getSpellProjectile(spell)?.projectile_type_id === projectile_type_id,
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

import { describe, expect, test } from "bun:test";
import { getProjectileImpactAmount } from "@/Combat/ServerProjectileState";
import { isFlowerBlockType } from "@/Blocks/flower-block-types";
import {
  SPELLS,
  getSpellDefinition,
  getSpellProjectile,
  isSpellId,
  listSpellDefinitions,
  spellIds,
  type SpellDefinition,
} from "./Spell";
import { getSpellProjectileCount } from "./Spell";
import { projectileTypeIds } from "./ServerProjectileState";
import { isPlayerStatId } from "@/PlayerStats/PlayerStatId";
import {
  getSkillDefinition,
  isAbilitySkill,
  isSkillTreeId,
  skillIds,
} from "@/SkillTrees";
import { listItemTypeDefinitions } from "@/Inventory/item-type-registry";
import { getStatusEffectDefinition } from "@/StatusEffects/status-effect-registry";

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
      expect(definition.recast_seconds ?? 1).toBeGreaterThan(0);
      expect(definition.display_name.length).toBeGreaterThan(0);
      expect(definition.icon_path.startsWith("/")).toBe(true);
      expect(isPlayerStatId(definition.governing_stat)).toBeTrue();

      const { effect } = definition;
      switch (effect.kind) {
        case "projectile":
          expect(projectileTypeIds).toContain(effect.projectile_type_id);
          if (effect.impact.kind === "buff") {
            // A buffing projectile lays player effects and nothing else
            for (const grant of effect.impact.effects) {
              expect(getStatusEffectDefinition(grant.effect_id).target).toBe("player");
            }
          } else {
            expect(getProjectileImpactAmount(effect.impact)).toBeGreaterThan(0);
          }
          // Debuffs a wounding projectile lays are mob effects
          if (effect.impact.kind === "damage") {
            for (const grant of effect.impact.effects ?? []) {
              expect(getStatusEffectDefinition(grant.effect_id).target).toBe("mob");
            }
          }
          expect(effect.speed).toBeGreaterThan(0);
          expect(effect.lifetime_seconds).toBeGreaterThan(0);
          expect(effect.hit_radius).toBeGreaterThan(0);
          expect(getSpellProjectileCount(effect)).toBeGreaterThanOrEqual(1);
          // A fan needs a spread, and a single projectile none
          expect((effect.spread_radians ?? 0) > 0).toBe(getSpellProjectileCount(effect) > 1);
          expect(effect.gravity ?? 0).toBeGreaterThanOrEqual(0);
          expect(effect.scale ?? 1).toBeGreaterThan(0);
          break;
        case "self_heal":
          expect(effect.heal_amount).toBeGreaterThan(0);
          break;
        case "self_regen":
          expect(effect.heal_amount).toBeGreaterThan(0);
          expect(effect.duration_seconds).toBeGreaterThan(0);
          break;
        case "flower_field":
          expect(effect.radius).toBeGreaterThan(0);
          expect(effect.max_flowers).toBeGreaterThan(0);
          expect(effect.clumps).toBeGreaterThanOrEqual(1);
          expect(effect.flowers.length).toBeGreaterThanOrEqual(effect.clumps);
          for (const flower of effect.flowers) {
            expect(isFlowerBlockType(flower)).toBeTrue();
          }
          break;
        case "self_buff":
          expect(effect.effects.length).toBeGreaterThan(0);
          for (const grant of effect.effects) {
            expect(getStatusEffectDefinition(grant.effect_id).target).toBe("player");
            expect(grant.duration_seconds).toBeGreaterThan(0);
          }
          break;
        case "aura_buff":
          expect(effect.radius).toBeGreaterThan(0);
          expect(effect.effects.length).toBeGreaterThan(0);
          for (const grant of effect.effects) {
            expect(getStatusEffectDefinition(grant.effect_id).target).toBe("player");
            expect(grant.duration_seconds).toBeGreaterThan(0);
          }
          break;
        case "aura_heal":
          expect(effect.radius).toBeGreaterThan(0);
          expect(effect.heal_amount).toBeGreaterThan(0);
          expect(effect.duration_seconds).toBeGreaterThan(0);
          break;
        case "area_strike":
          expect(effect.radius).toBeGreaterThan(0);
          expect(effect.damage).toBeGreaterThan(0);
          expect(effect.range).toBeGreaterThanOrEqual(0);
          expect(effect.range > 0).toBe(effect.target === "aim");
          for (const grant of effect.effects ?? []) {
            expect(getStatusEffectDefinition(grant.effect_id).target).toBe("mob");
          }
          // A strike throws back or drags in, never both
          expect(!!effect.knockback && !!effect.pull).toBeFalse();
          expect(effect.pull ?? 0).toBeGreaterThanOrEqual(0);
          break;
        case "chain_strike":
          expect(effect.range).toBeGreaterThan(0);
          expect(effect.damage).toBeGreaterThan(0);
          expect(effect.jumps).toBeGreaterThanOrEqual(0);
          expect(effect.jump_radius).toBeGreaterThan(0);
          expect(effect.falloff).toBeGreaterThan(0);
          expect(effect.falloff).toBeLessThanOrEqual(1);
          break;
        case "blink":
          expect(effect.distance).toBeGreaterThan(0);
          if (effect.strike) {
            expect(effect.strike.radius).toBeGreaterThan(0);
            expect(effect.strike.damage).toBeGreaterThan(0);
            for (const grant of effect.strike.effects ?? []) {
              expect(getStatusEffectDefinition(grant.effect_id).target).toBe("mob");
            }
          }
          break;
        case "grow_crops":
          expect(effect.radius).toBeGreaterThan(0);
          expect(effect.stages).toBeGreaterThanOrEqual(1);
          break;
        case "cone_strike":
          expect(effect.range).toBeGreaterThan(0);
          expect(effect.half_angle_radians).toBeGreaterThan(0);
          expect(effect.half_angle_radians).toBeLessThan(Math.PI / 2);
          expect(effect.damage).toBeGreaterThan(0);
          for (const grant of effect.effects ?? []) {
            expect(getStatusEffectDefinition(grant.effect_id).target).toBe("mob");
          }
          break;
        case "zone":
          expect(effect.radius).toBeGreaterThan(0);
          expect(effect.range > 0).toBe(effect.target === "aim");
          expect(effect.pulse_seconds).toBeGreaterThan(0);
          expect(effect.duration_seconds).toBeGreaterThanOrEqual(effect.pulse_seconds);
          // A zone does something every pulse: wounds, hinders or mends
          expect((effect.damage ?? 0) > 0 || (effect.heal ?? 0) > 0 || (effect.effects ?? []).length > 0).toBeTrue();
          for (const grant of effect.effects ?? []) {
            expect(getStatusEffectDefinition(grant.effect_id).target).toBe("mob");
          }
          break;
        case "sky_barrage":
          expect(projectileTypeIds).toContain(effect.projectile_type_id);
          expect(effect.range).toBeGreaterThan(0);
          expect(effect.radius).toBeGreaterThan(0);
          expect(effect.count).toBeGreaterThanOrEqual(1);
          expect(effect.height).toBeGreaterThan(0);
          expect(effect.stagger_height).toBeGreaterThanOrEqual(0);
          expect(effect.speed).toBeGreaterThan(0);
          expect(effect.hit_radius).toBeGreaterThan(0);
          expect(effect.impact.kind).toBe("damage");
          expect(getProjectileImpactAmount(effect.impact)).toBeGreaterThan(0);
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

  test("every projectile type but the arrow is launched by spells of one school", () => {
    // Arrows are loosed by bows (see @/Archery), never cast; a barrage
    // calls its projectiles down out of the sky
    for (const projectile_type_id of projectileTypeIds.filter(
      (id) => id !== "arrow",
    )) {
      const launchers = listSpellDefinitions().filter(
        (spell) =>
          getSpellProjectile(spell)?.projectile_type_id === projectile_type_id ||
          (spell.effect.kind === "sky_barrage" && spell.effect.projectile_type_id === projectile_type_id),
      );
      expect(launchers.length).toBeGreaterThanOrEqual(1);
      expect(new Set(launchers.map((spell) => spell.skill_tree_id)).size).toBe(1);
    }
  });

  test("every spell trains the school tree its governing stat names", () => {
    for (const spell of listSpellDefinitions()) {
      expect(isSkillTreeId(spell.skill_tree_id)).toBeTrue();
      expect(spell.skill_tree_id as string).toBe(spell.governing_stat);
    }
  });

  test("every spell is a staff's own or taught by exactly one ability skill of its school", () => {
    const innate = new Set<string>();
    for (const item of listItemTypeDefinitions()) {
      if (item.use_action?.kind === "spell") {
        innate.add(item.use_action.spell_id);
        if (item.use_action.secondary_spell_id) {
          innate.add(item.use_action.secondary_spell_id);
        }
      }
    }
    for (const spell of listSpellDefinitions()) {
      const teachers = skillIds
        .map((skill_id) => getSkillDefinition(skill_id))
        .filter(
          (skill) =>
            isAbilitySkill(skill) &&
            skill.ability.kind === "spell" &&
            skill.ability.spell_id === spell.spell_id,
        );
      if (innate.has(spell.spell_id)) {
        expect(teachers).toHaveLength(0);
      } else {
        expect(teachers).toHaveLength(1);
        expect(teachers[0]!.tree_id).toBe(spell.skill_tree_id);
      }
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

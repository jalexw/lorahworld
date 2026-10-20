// ability-summary.ts
//
// How an ability reads in the skills dialog, the inventory's abilities
// panel, the ability bar and the wiki: its name and icon (from the spell or
// strike registry), a one-line summary of its numbers, and the weapons that
// can hold it. Pure, so every place shows the same words.

import {
  getMeleeStrikeDefinition,
  getSpellDefinition,
  getSpellProjectileCount,
  type SpellDefinition,
} from "@lorahworld/common/Combat";
import {
  getStatusEffectDefinition,
  type IStatusEffectGrant,
} from "@lorahworld/common/StatusEffects";
import { listItemTypeDefinitions } from "@lorahworld/common/Inventory";
import { describeSkillAbility } from "@lorahworld/common/ItemAbilities";
import type { SkillAbility, SkillTreeId } from "@lorahworld/common/SkillTrees";

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, "");
}

/** The effects a spell lays, e.g. "Haste 15 s" or "Bound 4 s". */
export function describeStatusGrants(grants: readonly IStatusEffectGrant[]): string {
  return grants
    .map(
      (grant) =>
        `${getStatusEffectDefinition(grant.effect_id).display_name} ${formatNumber(grant.duration_seconds)} s`,
    )
    .join(", ");
}

/**
 * What a spell's cast does, e.g. "3 × 12 damage", "heals 60 over 6 s",
 * "up to 18 flowers", "Haste 15 s", "allies in 6: Water Walking 30 s" or
 * "55 damage in 3.5, Burning 4 s".
 */
export function describeSpellPayload(spell: SpellDefinition): string {
  const { effect } = spell;
  switch (effect.kind) {
    case "projectile": {
      const count: number = getSpellProjectileCount(effect);
      if (effect.impact.kind === "buff") {
        return `an ally: ${describeStatusGrants(effect.impact.effects)}`;
      }
      const amount = `${formatNumber(effect.impact.amount)} ${effect.impact.kind === "damage" ? "damage" : "healing"}`;
      const riders: string =
        effect.impact.kind === "damage"
          ? [
              effect.impact.drain
                ? `, drains ${Math.round(effect.impact.drain * 100)}%`
                : "",
              effect.impact.effects ? `, ${describeStatusGrants(effect.impact.effects)}` : "",
            ].join("")
          : "";
      return `${count > 1 ? `${count} × ${amount}` : amount}${riders}`;
    }
    case "self_heal":
      return `heals you ${formatNumber(effect.heal_amount)}`;
    case "self_regen":
      return `heals you ${formatNumber(effect.heal_amount)} over ${formatNumber(effect.duration_seconds)} s`;
    case "flower_field":
      return `up to ${formatNumber(effect.max_flowers)} flowers`;
    case "self_buff":
      return describeStatusGrants(effect.effects);
    case "aura_buff":
      return `party in ${formatNumber(effect.radius)}: ${describeStatusGrants(effect.effects)}`;
    case "aura_heal":
      return `party in ${formatNumber(effect.radius)}: heals ${formatNumber(effect.heal_amount)} over ${formatNumber(effect.duration_seconds)} s`;
    case "area_strike": {
      const riders: string = effect.effects ? `, ${describeStatusGrants(effect.effects)}` : "";
      const where: string = effect.target === "caster" ? "around you" : "where you aim";
      const knockback: string = effect.knockback
        ? `, knocked back ${formatNumber(effect.knockback)}`
        : "";
      return `${formatNumber(effect.damage)} damage ${where} (${formatNumber(effect.radius)} radius)${knockback}${riders}`;
    }
    case "chain_strike": {
      const riders: string = effect.effects ? `, ${describeStatusGrants(effect.effects)}` : "";
      return `${formatNumber(effect.damage)} damage, leaps to ${formatNumber(effect.jumps)} more${riders}`;
    }
    case "blink":
      return `teleports you up to ${formatNumber(effect.distance)} blocks`;
    case "grow_crops":
      return `crops in ${formatNumber(effect.radius)} grow ${formatNumber(effect.stages)} stage${effect.stages === 1 ? "" : "s"}`;
  }
}

/** An ability's numbers on one line, e.g. "30 mana · 1.2 s · 3 × 12 damage". */
export function describeAbilityStats(ability: SkillAbility): string {
  switch (ability.kind) {
    case "spell": {
      const spell = getSpellDefinition(ability.spell_id);
      return [
        `${formatNumber(spell.mana_cost)} mana`,
        spell.recast_seconds
          ? `${formatNumber(spell.recast_seconds)} s recast`
          : `${formatNumber(spell.cooldown_seconds)} s`,
        describeSpellPayload(spell),
      ].join(" · ");
    }
    case "melee_strike": {
      const strike = getMeleeStrikeDefinition(ability.strike_id);
      const arc: number = Math.round((strike.arc_radians * 180) / Math.PI);
      return [
        `${formatNumber(strike.damage)} damage`,
        `${formatNumber(strike.range)} reach`,
        arc >= 360 ? "all around" : `${arc}° arc`,
        `${formatNumber(strike.cooldown_seconds)} s`,
      ].join(" · ");
    }
  }
}

/** The names of the weapons that hold a tree's abilities, e.g. ["Fire Staff"]. */
export function listAbilityWeaponNames(tree_id: SkillTreeId): string[] {
  return listItemTypeDefinitions()
    .filter((item) => item.ability_slots?.tree_id === tree_id)
    .map((item) => item.display_name);
}

/** "a Fire Staff", "a Fire Staff or an Iron Sword". */
export function formatWeaponList(names: readonly string[]): string {
  const withArticles = names.map(
    (name) => `${/^[aeiou]/i.test(name) ? "an" : "a"} ${name}`,
  );
  if (withArticles.length <= 1) {
    return withArticles[0] ?? "a weapon";
  }
  return `${withArticles.slice(0, -1).join(", ")} or ${withArticles[withArticles.length - 1]}`;
}

export interface IAbilitySummary {
  display_name: string;
  icon_path: string;
  description: string;
  stats: string;
}

export function summarizeAbility(ability: SkillAbility): IAbilitySummary {
  return { ...describeSkillAbility(ability), stats: describeAbilityStats(ability) };
}

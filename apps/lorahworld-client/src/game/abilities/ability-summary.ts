// ability-summary.ts
//
// How an ability reads in the skills dialog, the inventory's abilities
// panel, the ability bar and the wiki: its name and icon (from the spell or
// strike registry), a one-line summary of its numbers, and the weapons that
// can hold it. Pure, so every place shows the same words. What a spell's
// cast does is worded in `spell-payload-summary.ts`.

import { getMeleeStrikeDefinition, getSpellDefinition } from "@lorahworld/common/Combat";
import { listItemTypeDefinitions } from "@lorahworld/common/Inventory";
import { describeSkillAbility } from "@lorahworld/common/ItemAbilities";
import type { SkillAbility, SkillTreeId } from "@lorahworld/common/SkillTrees";
import { describeSpellPayload, formatSummaryNumber as formatNumber } from "./spell-payload-summary";

export { describeSpellPayload, describeStatusGrants } from "./spell-payload-summary";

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

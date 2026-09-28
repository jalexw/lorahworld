import type { SkillAbility } from "@/SkillTrees";
import { getSpellDefinition } from "@/Combat/Spell";
import { getMeleeStrikeDefinition } from "@/Combat/MeleeStrike";

/** The name, icon and blurb of an ability, whichever registry it lives in. */
export interface ISkillAbilitySummary {
  display_name: string;
  icon_path: string;
  description: string;
}

/** What the ability bar, the abilities panel and the wiki show for an ability. */
export function describeSkillAbility(ability: SkillAbility): ISkillAbilitySummary {
  switch (ability.kind) {
    case "spell": {
      const spell = getSpellDefinition(ability.spell_id);
      return {
        display_name: spell.display_name,
        icon_path: spell.icon_path,
        description: spell.description,
      };
    }
    case "melee_strike": {
      const strike = getMeleeStrikeDefinition(ability.strike_id);
      return {
        display_name: strike.display_name,
        icon_path: strike.icon_path,
        description: strike.description,
      };
    }
  }
}

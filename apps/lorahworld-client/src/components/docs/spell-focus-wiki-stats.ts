// spell-focus-wiki-stats.ts
//
// What the wiki says about a spell focus (`use_action: spell`): its form —
// a staff casts every spell as the spell's entry has it, a wand quicker but
// softer (`spell_focus`, `@lorahworld/common/Inventory`) — and, for each
// spell it casts on its own, the mana, cooldown, recast and power as they
// come out through it.

import {
  getSpellDefinition,
  type SpellDefinition,
} from "@lorahworld/common/Combat";
import {
  SPELL_FOCUS_FORM_NAMES,
  STAFF_SPELL_FOCUS,
  type IItemSpellFocus,
  type ItemTypeDefinition,
} from "@lorahworld/common/Inventory";
import { getPlayerStatDefinition } from "@lorahworld/common/PlayerStats";
import { describeSpellPayload } from "@/game/abilities/ability-summary";
import type { WikiStat } from "./wiki-stat-list";
import { describeSpellPower, getSpellPowerKind } from "./spell-wiki-stats";
import { formatNumber, formatPercent, formatSeconds } from "./stat-formatting";

/** A spell item's focus: its own, or a staff's for one that names none. */
export function getItemSpellFocus(definition: ItemTypeDefinition): IItemSpellFocus {
  return definition.spell_focus ?? STAFF_SPELL_FOCUS;
}

/** "Casts quicker but softer: 80% power, 70% cooldowns" — what a focus does to a cast. */
export function describeSpellFocus(focus: IItemSpellFocus): string {
  const changes: string[] = [];
  if (focus.power_multiplier !== 1) {
    changes.push(`${formatPercent(focus.power_multiplier)} of the damage and healing`);
  }
  if (focus.cooldown_multiplier !== 1) {
    changes.push(`${formatPercent(focus.cooldown_multiplier)} of the cooldown and recast`);
  }
  if (focus.mana_cost_multiplier !== 1) {
    changes.push(`${formatPercent(focus.mana_cost_multiplier)} of the mana`);
  }
  return changes.length > 0
    ? `Every spell cast through it — its own and the ones bound to it — has ${changes.join(", ")} its entry on the Spells page quotes`
    : "Casts every spell exactly as its entry on the Spells page has it";
}

/** The focus's form and, where it differs from a staff, what it does to every cast. */
export function buildSpellFocusFormWikiStats(focus: IItemSpellFocus): WikiStat[] {
  const rows: WikiStat[] = [
    { label: "Spell focus", value: SPELL_FOCUS_FORM_NAMES[focus.form], hint: describeSpellFocus(focus) },
  ];
  if (focus.power_multiplier !== 1) {
    rows.push({
      label: "Cast power",
      value: formatPercent(focus.power_multiplier),
      hint: "Of every spell's damage and healing; the effects a spell lays last as long",
    });
  }
  if (focus.cooldown_multiplier !== 1) {
    rows.push({
      label: "Cast cooldowns",
      value: formatPercent(focus.cooldown_multiplier),
      hint: "Of every spell's cooldown and recast: it casts again sooner",
    });
  }
  if (focus.mana_cost_multiplier !== 1) {
    rows.push({ label: "Mana per cast", value: formatPercent(focus.mana_cost_multiplier) });
  }
  return rows;
}

/** "The spell's 1s × the wand's 70%", or nothing through a neutral focus. */
function scaledHint(base: string, multiplier: number, focus: IItemSpellFocus): string | undefined {
  return multiplier === 1
    ? undefined
    : `The spell's ${base} × the ${SPELL_FOCUS_FORM_NAMES[focus.form].toLowerCase()}'s ${formatPercent(multiplier)}`;
}

/**
 * What a focus inherits from one of its spells, through the focus: its
 * cost, cooldown, recast and the damage or healing it lands (or the effects
 * it lays). Labels are prefixed with the click that casts it when the focus
 * carries a spell on each button.
 */
export function buildFocusSpellWikiStats(
  spell: SpellDefinition,
  focus: IItemSpellFocus,
  click: "Left click" | "Right click" | undefined,
): WikiStat[] {
  const prefix: string = click ? `${click}: ` : "";
  const power = describeSpellPower(spell, focus.power_multiplier);
  const governing: string = getPlayerStatDefinition(spell.governing_stat).display_name;
  const kind = getSpellPowerKind(spell.effect);
  const scaled: boolean = kind === "damage" || kind === "healing";
  return [
    ...(click ? [{ label: click, value: `Casts ${spell.display_name}` }] : []),
    {
      label: `${prefix}Mana cost`,
      value: formatNumber(spell.mana_cost * focus.mana_cost_multiplier),
      hint: scaledHint(String(spell.mana_cost), focus.mana_cost_multiplier, focus),
    },
    {
      label: `${prefix}Cooldown`,
      value: formatSeconds(spell.cooldown_seconds * focus.cooldown_multiplier),
      hint: scaledHint(formatSeconds(spell.cooldown_seconds), focus.cooldown_multiplier, focus),
    },
    ...(spell.recast_seconds
      ? [
          {
            label: `${prefix}Recast`,
            value: formatSeconds(spell.recast_seconds * focus.cooldown_multiplier),
            hint: `Before ${spell.display_name} itself can be cast again`,
          },
        ]
      : []),
    {
      label: `${prefix}${power.label}`,
      value: power.value,
      hint: `${spell.display_name}: ${describeSpellPayload(spell)}${scaled ? `, scaled by ${governing}${focus.power_multiplier !== 1 ? ` and the ${SPELL_FOCUS_FORM_NAMES[focus.form].toLowerCase()}'s ${formatPercent(focus.power_multiplier)}` : ""}` : ""}`,
    },
  ];
}

/** Everything a spell item's entry quotes about casting: its focus and its spells. */
export function buildSpellItemWikiStats(definition: ItemTypeDefinition): WikiStat[] {
  const use_action = definition.use_action;
  if (use_action?.kind !== "spell") {
    return [];
  }
  const focus: IItemSpellFocus = getItemSpellFocus(definition);
  const spell: SpellDefinition = getSpellDefinition(use_action.spell_id);
  const secondary: SpellDefinition | undefined =
    use_action.secondary_spell_id !== undefined
      ? getSpellDefinition(use_action.secondary_spell_id)
      : undefined;
  return [
    ...buildSpellFocusFormWikiStats(focus),
    ...buildFocusSpellWikiStats(spell, focus, secondary ? "Left click" : undefined),
    ...(secondary ? buildFocusSpellWikiStats(secondary, focus, "Right click") : []),
  ];
}

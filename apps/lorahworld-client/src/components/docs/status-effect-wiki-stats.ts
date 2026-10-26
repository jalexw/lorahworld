// status-effect-wiki-stats.ts
//
// What the wiki says about status effects (`@lorahworld/common/StatusEffects`):
// who each is laid on, what its magnitude means, and the spells and
// potions that lay it — found by walking the spell and potion registries
// for grants, so a new spell's buff or debuff (or a new potion) shows up
// on its effect's entry by existing.

import { listSpellDefinitions, type SpellDefinition } from "@lorahworld/common/Combat";
import {
  formatStatusEffectMagnitude,
  getStatusEffectDefinition,
  type IStatusEffectGrant,
  type StatusEffectDefinition,
  type StatusEffectId,
  type StatusEffectMagnitudeFormat,
  type StatusEffectTarget,
} from "@lorahworld/common/StatusEffects";
import { listPotionsLayingEffect, type IPotionDefinition } from "@lorahworld/common/Potions";
import type { WikiStat } from "./wiki-stat-list";
import { formatSeconds } from "./stat-formatting";

export const STATUS_EFFECTS_WIKI_HREF = "/docs/effects" as const satisfies string;

/** Anchor id for an effect's entry on the status effects page. */
export function statusEffectWikiAnchorId(effect_id: StatusEffectId): string {
  return `effect-${effect_id}`;
}

/** A link straight to an effect's entry. */
export function statusEffectWikiHref(effect_id: StatusEffectId): string {
  return `${STATUS_EFFECTS_WIKI_HREF}#${statusEffectWikiAnchorId(effect_id)}`;
}

/** The badge an effect wears: a buff on players, a debuff on mobs. */
export const STATUS_EFFECT_TARGET_LABELS: Record<StatusEffectTarget, string> = {
  player: "Buff",
  mob: "Debuff",
};

const STATUS_EFFECT_TARGET_HINTS: Record<StatusEffectTarget, string> = {
  player: "Laid on players — the caster, or the allies a spell reaches — and shown beside your health while it lasts",
  mob: "Laid on the mobs a spell strikes; it never touches a player",
};

const MAGNITUDE_FORMAT_HINTS: Record<StatusEffectMagnitudeFormat, string> = {
  percent_bonus: "Added on top while it lasts — this much unless the spell lays it stronger or weaker",
  percent_reduction: "Taken off while it lasts — this much unless the spell lays it stronger or weaker",
  points: "A pool drawn down as it works: it ends early once spent",
  points_per_second: "Every second while it lasts",
};

/** Every status effect a spell lays, in the order its definition lists them. */
export function listSpellStatusGrants(spell: SpellDefinition): readonly IStatusEffectGrant[] {
  const { effect } = spell;
  switch (effect.kind) {
    case "self_buff":
    case "aura_buff":
      return effect.effects;
    case "area_strike":
    case "chain_strike":
      return effect.effects ?? [];
    case "projectile":
      return effect.impact.kind === "heal" ? [] : (effect.impact.effects ?? []);
    case "self_heal":
    case "self_regen":
    case "flower_field":
    case "aura_heal":
    case "blink":
    case "grow_crops":
      return [];
  }
}

/** A grant's strength as the HUD prints it ("+35%", "40", "6/s"), or null for an on/off effect. */
export function formatStatusGrantMagnitude(grant: IStatusEffectGrant): string | null {
  const magnitude = getStatusEffectDefinition(grant.effect_id).magnitude;
  return magnitude
    ? formatStatusEffectMagnitude(grant.effect_id, grant.magnitude ?? magnitude.default)
    : null;
}

/** "Haste +35% for 15s", "Water Walking for 30s", "Barrier 40 for 10s". */
export function describeStatusEffectGrant(grant: IStatusEffectGrant): string {
  const magnitude: string | null = formatStatusGrantMagnitude(grant);
  return `${getStatusEffectDefinition(grant.effect_id).display_name}${magnitude ? ` ${magnitude}` : ""} for ${formatSeconds(grant.duration_seconds)}`;
}

/** Several grants on one line: "Haste +30% for 45s, Water Walking for 45s". */
export function describeStatusEffectGrants(grants: readonly IStatusEffectGrant[]): string {
  return grants.map(describeStatusEffectGrant).join(", ");
}

/** The spells that lay an effect, registry order. */
export function listSpellsLayingStatusEffect(effect_id: StatusEffectId): SpellDefinition[] {
  return listSpellDefinitions().filter((spell) =>
    listSpellStatusGrants(spell).some((grant) => grant.effect_id === effect_id),
  );
}

/** "Inner Fire (+25%, 12s)": how strongly, and how long, one spell lays an effect. */
function describeSpellGrantOf(spell: SpellDefinition, effect_id: StatusEffectId): string {
  const grant = listSpellStatusGrants(spell).find((entry) => entry.effect_id === effect_id);
  if (!grant) {
    return spell.display_name;
  }
  const magnitude: string | null = formatStatusGrantMagnitude(grant);
  return `${spell.display_name} (${magnitude ? `${magnitude}, ` : ""}${formatSeconds(grant.duration_seconds)})`;
}

/** "Potion of Might (+20%, 90s)": how strongly, and how long, a potion lays an effect. */
export function describePotionGrantOf(potion: IPotionDefinition, effect_id: StatusEffectId): string {
  const grant = potion.effects.find((entry) => entry.effect_id === effect_id);
  if (!grant) {
    return potion.display_name;
  }
  const magnitude: string | null = formatStatusGrantMagnitude(grant);
  return `${potion.display_name} (${magnitude ? `${magnitude}, ` : ""}${formatSeconds(grant.duration_seconds)})`;
}

/**
 * Who an effect is laid on, what its magnitude means, and the spells — and
 * any potions — that lay it.
 */
export function buildStatusEffectWikiStats(definition: StatusEffectDefinition): WikiStat[] {
  const { effect_id, magnitude, target } = definition;
  const spells: SpellDefinition[] = listSpellsLayingStatusEffect(effect_id);
  const potions: readonly IPotionDefinition[] = listPotionsLayingEffect(effect_id);
  return [
    {
      label: "Laid on",
      value: target === "player" ? "Players" : "Mobs",
      hint: STATUS_EFFECT_TARGET_HINTS[target],
    },
    magnitude
      ? {
          label: magnitude.label,
          value: formatStatusEffectMagnitude(effect_id, magnitude.default) ?? "—",
          hint: MAGNITUDE_FORMAT_HINTS[magnitude.format],
        }
      : {
          label: "Strength",
          value: "On or off",
          hint: "It has no magnitude: while it lasts, it simply holds",
        },
    {
      label: "Laid by",
      value:
        spells.length > 0
          ? spells.map((spell) => describeSpellGrantOf(spell, effect_id)).join(", ")
          : potions.length > 0
            ? "No spell — only a potion"
            : "No spell yet",
      hint: "How strongly and for how long each spell lays it, before the caster's skills and governing stat stretch the time",
    },
    ...(potions.length > 0
      ? [
          {
            label: "Brewed into",
            value: potions.map((potion) => describePotionGrantOf(potion, effect_id)).join(", "),
            hint: "How strongly and for how long each potion lays it on whoever drinks it, before the drinker's alchemy skills stretch the time",
          },
        ]
      : []),
  ];
}

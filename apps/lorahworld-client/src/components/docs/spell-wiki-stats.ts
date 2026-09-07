import {
  getSpellProjectile,
  type SpellDefinition,
  type SpellProjectileConfig,
} from "@lorahworld/common/Combat";
import {
  listItemTypeDefinitions,
  type ItemTypeDefinition,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import { getPlayerStatDefinition } from "@lorahworld/common/PlayerStats";
import type { WikiStat } from "./wiki-stat-list";
import {
  formatDistance,
  formatSeconds,
  formatSpeed,
} from "./stat-formatting";

/**
 * How far a spell's projectile can travel before it fizzles out: it flies in
 * a straight line at a constant speed for its whole lifetime. Zero for a
 * spell that launches no projectile.
 */
export function spellProjectileRange(spell: SpellDefinition): number {
  const projectile: SpellProjectileConfig | null = getSpellProjectile(spell);
  return projectile ? projectile.speed * projectile.lifetime_seconds : 0;
}

/**
 * The one number a spell is about — its damage or its healing — with a label
 * saying which, so items and spells quote it the same way.
 */
export function describeSpellPower(spell: SpellDefinition): {
  label: string;
  value: string;
} {
  const { effect } = spell;
  switch (effect.kind) {
    case "projectile":
      return effect.impact.kind === "heal"
        ? { label: "Healing on hit", value: String(effect.impact.amount) }
        : { label: "Damage on hit", value: String(effect.impact.amount) };
    case "self_heal":
      return { label: "Healing", value: String(effect.heal_amount) };
    default: {
      const _exhaustive: never = effect;
      return _exhaustive;
    }
  }
}

/** Short label for what a spell does, for badges and hints. */
export function describeSpellEffect(spell: SpellDefinition): string {
  const { effect } = spell;
  switch (effect.kind) {
    case "projectile":
      return effect.impact.kind === "heal"
        ? "Healing projectile"
        : "Damaging projectile";
    case "self_heal":
      return "Self-heal";
    default: {
      const _exhaustive: never = effect;
      return _exhaustive;
    }
  }
}

/** The stats the wiki shows for a spell. */
export function buildSpellWikiStats(spell: SpellDefinition): WikiStat[] {
  const governingStat = getPlayerStatDefinition(spell.governing_stat);
  const power = describeSpellPower(spell);
  const stats: WikiStat[] = [
    { label: "Mana cost", value: String(spell.mana_cost) },
    { label: "Cooldown", value: formatSeconds(spell.cooldown_seconds) },
    {
      label: power.label,
      value: power.value,
      hint: `With ${governingStat.display_name} at its base value`,
    },
    {
      label: "Governed by",
      value: governingStat.display_name,
      hint: `The caster's stat that scales the ${power.label === "Damage on hit" ? "damage" : "healing"}`,
    },
  ];
  const { effect } = spell;
  if (effect.kind === "projectile") {
    stats.push(
      { label: "Projectile speed", value: formatSpeed(effect.speed) },
      {
        label: "Range",
        value: formatDistance(spellProjectileRange(spell)),
        hint: `Fizzles out after ${formatSeconds(effect.lifetime_seconds)}`,
      },
      {
        label: "Hit radius",
        value: formatDistance(effect.hit_radius),
        hint:
          effect.impact.kind === "heal"
            ? "How close the orb must pass to mend something — a mob counts, and the caster never does"
            : "How close the projectile must pass to connect",
      },
    );
  } else {
    stats.push({
      label: "Target",
      value: "The caster",
      hint: "Cannot be cast at full health; healing past the maximum is lost",
    });
  }
  return stats;
}

/**
 * The item types that cast a spell when used, on either click. Derived from
 * the item registry rather than listed on the spell, so a new spell focus
 * shows up on the spell's wiki entry for free.
 */
export function listItemTypesCastingSpell(
  spell_id: SpellDefinition["spell_id"],
): ItemTypeDefinition[] {
  return listItemTypeDefinitions().filter(
    (item: ItemTypeDefinition): boolean =>
      item.use_action?.kind === "spell" &&
      (item.use_action.spell_id === spell_id ||
        item.use_action.secondary_spell_id === spell_id),
  );
}

/** Anchor id for a spell's entry, so items can link straight to it. */
export function spellWikiAnchorId(spell_id: string): string {
  return `spell-${spell_id}`;
}

/** Anchor id for an item's entry. */
export function itemWikiAnchorId(item_type_id: ItemTypeId): string {
  return `item-${item_type_id}`;
}

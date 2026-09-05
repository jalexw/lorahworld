import type { SpellDefinition } from "@lorahworld/common/Combat";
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
 * a straight line at a constant speed for its whole lifetime.
 */
export function spellProjectileRange(spell: SpellDefinition): number {
  return spell.projectile.speed * spell.projectile.lifetime_seconds;
}

/** The stats the wiki shows for a spell. */
export function buildSpellWikiStats(spell: SpellDefinition): WikiStat[] {
  return [
    { label: "Mana cost", value: String(spell.mana_cost) },
    { label: "Cooldown", value: formatSeconds(spell.cooldown_seconds) },
    {
      label: "Damage on hit",
      value: String(spell.projectile.damage),
      hint: `With ${getPlayerStatDefinition(spell.governing_stat).display_name} at its base value`,
    },
    {
      label: "Governed by",
      value: getPlayerStatDefinition(spell.governing_stat).display_name,
      hint: "The caster's stat that scales the damage",
    },
    { label: "Projectile speed", value: formatSpeed(spell.projectile.speed) },
    {
      label: "Range",
      value: formatDistance(spellProjectileRange(spell)),
      hint: `Fizzles out after ${formatSeconds(spell.projectile.lifetime_seconds)}`,
    },
    {
      label: "Hit radius",
      value: formatDistance(spell.projectile.hit_radius),
      hint: "How close the projectile must pass to connect",
    },
  ];
}

/**
 * The item types that cast a spell when used. Derived from the item registry
 * rather than listed on the spell, so a new spell focus shows up on the
 * spell's wiki entry for free.
 */
export function listItemTypesCastingSpell(
  spell_id: SpellDefinition["spell_id"],
): ItemTypeDefinition[] {
  return listItemTypeDefinitions().filter(
    (item: ItemTypeDefinition): boolean =>
      item.use_action?.kind === "spell" && item.use_action.spell_id === spell_id,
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

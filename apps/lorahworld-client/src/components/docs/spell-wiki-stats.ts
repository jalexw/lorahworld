import {
  getSpellProjectile,
  getSpellProjectileCount,
  type SpellDefinition,
  type SpellProjectileConfig,
} from "@lorahworld/common/Combat";
import {
  getSkillTreeDefinition,
  isAbilitySkill,
  SKILLS,
  type AbilitySkillDefinition,
} from "@lorahworld/common/SkillTrees";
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
    case "self_regen":
      return {
        label: "Healing over time",
        value: `${effect.heal_amount} over ${formatSeconds(effect.duration_seconds)}`,
      };
    case "flower_field":
      return { label: "Flowers per cast", value: `Up to ${effect.max_flowers}` };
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
    case "self_regen":
      return "Healing over time";
    case "flower_field":
      return "Grows flowers";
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
  const { effect } = spell;
  // A flower field plants the same however strong its caster: the stat
  // only names its school
  const scales: boolean = effect.kind !== "flower_field";
  const stats: WikiStat[] = [
    { label: "Mana cost", value: String(spell.mana_cost) },
    { label: "Cooldown", value: formatSeconds(spell.cooldown_seconds) },
    {
      label: power.label,
      value: power.value,
      hint: scales
        ? `With ${governingStat.display_name} at its base value`
        : "Fewer where the open grass within reach runs out",
    },
    {
      label: "Governed by",
      value: governingStat.display_name,
      hint: scales
        ? `The caster's stat that scales the ${power.label === "Damage on hit" ? "damage" : "healing"}`
        : "Its school's stat; the field grows the same for every caster",
    },
    {
      label: "Trains",
      value: getSkillTreeDefinition(spell.skill_tree_id).display_name,
      hint: "Its school's skill tree, whose passive skills also tune it",
    },
  ];
  if (effect.kind === "projectile") {
    const count: number = getSpellProjectileCount(effect);
    if (count > 1) {
      stats.push({
        label: "Projectiles",
        value: `${count} in a fan`,
        hint: `Spread across ${Math.round(((effect.spread_radians ?? 0) * 180) / Math.PI)}° of aim, each carrying the full ${power.label === "Damage on hit" ? "damage" : "healing"}`,
      });
    }
    if ((effect.gravity ?? 0) > 0) {
      stats.push({
        label: "Flight",
        value: "Arcs",
        hint: "Falls under its own weight like an arrow: aim high to throw it far",
      });
    }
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
  } else if (effect.kind === "flower_field") {
    stats.push(
      {
        label: "Field radius",
        value: formatDistance(effect.radius),
        hint: "Open, level grass (lush or dry) this close to the caster may bloom; nothing grows over a block already standing there",
      },
      {
        label: "Kinds per field",
        value: String(effect.clumps),
        hint: `Picked at random from ${effect.flowers.length} flowers, each grown in a clump of its own. Cannot be cast with no open grass in reach`,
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

/** The ability skill that teaches a spell, or null for a staff's own spell. */
export function findSkillTeachingSpell(
  spell_id: SpellDefinition["spell_id"],
): AbilitySkillDefinition | null {
  return (
    Object.values(SKILLS).find(
      (skill): skill is AbilitySkillDefinition =>
        isAbilitySkill(skill) &&
        skill.ability.kind === "spell" &&
        skill.ability.spell_id === spell_id,
    ) ?? null
  );
}

/**
 * The item types that cast a spell when used, on either click — or, for a
 * spell a school's tree teaches, the weapons that can be taught it. Derived
 * from the item and skill registries rather than listed on the spell, so a
 * new spell focus shows up on the spell's wiki entry for free.
 */
export function listItemTypesCastingSpell(
  spell_id: SpellDefinition["spell_id"],
): ItemTypeDefinition[] {
  const teacher = findSkillTeachingSpell(spell_id);
  return listItemTypeDefinitions().filter(
    (item: ItemTypeDefinition): boolean =>
      (item.use_action?.kind === "spell" &&
        (item.use_action.spell_id === spell_id ||
          item.use_action.secondary_spell_id === spell_id)) ||
      (teacher !== null && item.ability_slots?.tree_id === teacher.tree_id),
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

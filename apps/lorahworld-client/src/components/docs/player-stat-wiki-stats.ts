import {
  listSpellDefinitions,
  type SpellDefinition,
} from "@lorahworld/common/Combat";
import {
  PLAYER_STAT_BASE_VALUE,
  PLAYER_STAT_MAX_VALUE,
  PLAYER_STAT_MIN_VALUE,
  type PlayerStatCategory,
  type PlayerStatDefinition,
  type PlayerStatId,
} from "@lorahworld/common/PlayerStats";
import type { WikiStat } from "./wiki-stat-list";

export const PLAYER_STAT_CATEGORY_LABELS: Record<PlayerStatCategory, string> = {
  combat: "Combat",
  body: "Body",
  magic: "Magic",
};

/**
 * The spells a stat governs — whose damage or healing it scales. Derived from the spell registry
 * (each spell names its `governing_stat`) rather than listed on the stat,
 * so a new spell shows up under its magic stat for free.
 */
export function listSpellsGovernedByStat(
  stat_id: PlayerStatId,
): SpellDefinition[] {
  return listSpellDefinitions().filter(
    (spell: SpellDefinition): boolean => spell.governing_stat === stat_id,
  );
}

/**
 * What a stat does to the number it governs, as the wiki phrases it: every
 * modifier is the stat's ratio against the base value.
 */
export function describePlayerStatEffect(definition: PlayerStatDefinition): string {
  const doubled: number = definition.base_value * 2;
  switch (definition.stat_id) {
    case "defense":
      return `Hits are divided by the ratio to ${definition.base_value}: at ${doubled} every hit taken is halved.`;
    default:
      return `Scales by the ratio to ${definition.base_value}: at ${doubled} it is doubled, at ${definition.base_value / 2} halved.`;
  }
}

/** The stats the wiki shows for a player stat. */
export function buildPlayerStatWikiStats(
  definition: PlayerStatDefinition,
): WikiStat[] {
  const stats: WikiStat[] = [
    {
      label: "Category",
      value: PLAYER_STAT_CATEGORY_LABELS[definition.category],
    },
    {
      label: "Base value",
      value: String(definition.base_value),
      hint:
        definition.base_value === PLAYER_STAT_BASE_VALUE
          ? "Every character starts here; at this value the stat changes nothing"
          : "Every character starts here",
    },
    {
      label: "Range",
      value: `${PLAYER_STAT_MIN_VALUE} – ${PLAYER_STAT_MAX_VALUE}`,
      hint: "A stat is clamped into this range wherever it is set",
    },
    {
      label: "Effect",
      value: describePlayerStatEffect(definition),
    },
  ];
  const spells: SpellDefinition[] = listSpellsGovernedByStat(
    definition.stat_id,
  );
  if (spells.length > 0) {
    stats.push({
      label: "Governs",
      value: spells.map((spell) => spell.display_name).join(", "),
      hint: "Spells whose damage or healing this stat scales",
    });
  }
  return stats;
}

/** Anchor id for a stat's entry, so spells can link straight to it. */
export function playerStatWikiAnchorId(stat_id: PlayerStatId): string {
  return `stat-${stat_id}`;
}

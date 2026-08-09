import {
  listMobTypeDefinitions,
  type MobTypeDefinition,
  type MobTypeId,
} from "@lorahworld/common/Combat";
import type { WikiStat } from "./wiki-stat-list";
import {
  formatDistance,
  formatNumber,
  formatSeconds,
  formatSpeed,
} from "./stat-formatting";

/**
 * How often a mob type is picked when the world spawns something, as a share
 * of the spawn weights of every registered type. Derived from the registry
 * exactly the way the server's weighted roll is, so the wiki quotes the odds
 * the simulation actually uses.
 */
export function mobSpawnShare(definition: MobTypeDefinition): number {
  const totalWeight: number = listMobTypeDefinitions().reduce(
    (sum: number, candidate: MobTypeDefinition): number =>
      sum + candidate.spawn_weight,
    0,
  );
  if (totalWeight <= 0) {
    return 0;
  }
  return definition.spawn_weight / totalWeight;
}

/** Damage a mob deals per second while it stays in range of its target. */
export function mobDamagePerSecond(definition: MobTypeDefinition): number {
  if (definition.attack_cooldown_seconds <= 0) {
    throw new TypeError("Expected a positive attack cooldown!");
  }
  return definition.attack_damage / definition.attack_cooldown_seconds;
}

/** The stats the wiki shows for a mob type, straight from the registry. */
export function buildMobWikiStats(definition: MobTypeDefinition): WikiStat[] {
  return [
    { label: "Health", value: String(definition.max_health) },
    {
      label: "Attack damage",
      value: String(definition.attack_damage),
      hint: `${formatNumber(mobDamagePerSecond(definition))} per second while in range`,
    },
    {
      label: "Attack range",
      value: formatDistance(definition.attack_range),
      hint: `Attacks every ${formatSeconds(definition.attack_cooldown_seconds)}`,
    },
    {
      label: "Aggro radius",
      value: formatDistance(definition.aggro_radius),
      hint: "Come this close and it starts chasing you",
    },
    { label: "Chase speed", value: formatSpeed(definition.move_speed) },
    {
      label: "Wander speed",
      value: formatSpeed(definition.wander_speed),
      hint: "While nobody has its attention",
    },
    {
      label: "Hit radius",
      value: formatDistance(definition.hit_radius),
      hint: "How wide a target it is for swings and projectiles",
    },
    {
      label: "Spawn share",
      value: `${formatNumber(mobSpawnShare(definition) * 100, 0)}%`,
      hint: `Spawn weight ${definition.spawn_weight}`,
    },
  ];
}

/** Anchor id for a mob's entry, so other pages can link straight to it. */
export function mobWikiAnchorId(mob_type_id: MobTypeId): string {
  return `mob-${mob_type_id}`;
}

import {
  getSpellDefinition,
  listMobTypeDefinitions,
  type MobTypeDefinition,
  type MobTypeId,
} from "@lorahworld/common/Combat";
import type { WikiStat } from "./wiki-stat-list";
import { listStructuresGarrisonedBy } from "./structure-wiki-stats";
import {
  formatDistance,
  formatNumber,
  formatSeconds,
  formatSpeed,
} from "./stat-formatting";
import { describeMobLoot } from "./mob-loot-wiki-stats";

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

/**
 * Where a mob comes from: the weighted ambient roll, or — for a type with
 * no spawn weight — only as the garrison of the structures that post it.
 */
export function describeMobSpawn(definition: MobTypeDefinition): WikiStat {
  const structures = listStructuresGarrisonedBy(definition.mob_type_id);
  if (definition.spawn_weight <= 0 && structures.length > 0) {
    return {
      label: "Spawns at",
      value: structures.map((structure) => structure.display_name).join(", "),
      hint: "Never a random spawn: only appears to guard these structures",
    };
  }
  return {
    label: "Spawn share",
    value: `${formatNumber(mobSpawnShare(definition) * 100, 0)}%`,
    hint: `Spawn weight ${definition.spawn_weight}`,
  };
}

/** The stats the wiki shows for a mob type, straight from the registry. */
export function buildMobWikiStats(definition: MobTypeDefinition): WikiStat[] {
  const ranged = definition.ranged_attack;
  const loot: WikiStat | null = describeMobLoot(definition);
  return [
    { label: "Health", value: String(definition.max_health) },
    {
      label: ranged ? "Projectile damage" : "Attack damage",
      value: String(definition.attack_damage),
      hint: `${formatNumber(mobDamagePerSecond(definition))} per second while in range`,
    },
    ...(ranged
      ? [
          {
            label: "Ranged attack",
            value: `${getSpellDefinition(ranged.spell_id).display_name} projectile`,
            hint: `Fires from up to ${formatDistance(definition.attack_range)} away every ${formatSeconds(definition.attack_cooldown_seconds)}, and backs off from anyone closer than ${formatDistance(ranged.keep_distance)}`,
          },
        ]
      : [
          {
            label: "Attack range",
            value: formatDistance(definition.attack_range),
            hint: `Attacks every ${formatSeconds(definition.attack_cooldown_seconds)}`,
          },
        ]),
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
    describeMobSpawn(definition),
    ...(loot ? [loot] : []),
  ];
}

/** Anchor id for a mob's entry, so other pages can link straight to it. */
export function mobWikiAnchorId(mob_type_id: MobTypeId): string {
  return `mob-${mob_type_id}`;
}

import {
  TUTORIAL_DUMMY_RESPAWN_SECONDS,
  TUTORIAL_WORLD_NAME,
  getTutorialLayout,
} from "@lorahworld/common/Tutorial";
import {
  getMobSpawnShare,
  getSpellDefinition,
  listMobTypeDefinitions,
  MOB_FLEE_SECONDS,
  type MobSpawnLight,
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
import { describeMobFleece } from "./shepherd-wiki-stats";
import { describeMobVariants } from "./mob-variant-wiki-stats";
import { describeMobSpawnGround } from "./mob-spawn-ground-wiki-stats";
import { listDungeonsHolding } from "./dungeon-wiki-stats";

/**
 * How often a mob type is picked when the world spawns something in its
 * light, as a share of the spawn weights of the types that come out in the
 * same light (the monsters at night, the animals by day) — on its own
 * ground for a ground-bound mob (the turkey), else on ordinary ground.
 * Derived from the registry by the very function the server's weighted
 * roll draws from, so the wiki quotes the odds the simulation actually
 * uses.
 */
export function mobSpawnShare(definition: MobTypeDefinition): number {
  return getMobSpawnShare(definition);
}

/** When a mob comes out, in words. */
export const MOB_SPAWN_LIGHT_LABELS: Readonly<Record<MobSpawnLight, string>> = {
  darkness: "In the dark",
  daylight: "By day",
};

/** Damage a mob deals per second while it stays in range of its target. */
export function mobDamagePerSecond(definition: MobTypeDefinition): number {
  if (definition.attack_cooldown_seconds <= 0) {
    throw new TypeError("Expected a positive attack cooldown!");
  }
  return definition.attack_damage / definition.attack_cooldown_seconds;
}

/**
 * Where a mob comes from: the weighted ambient roll among the types that
 * come out in its light, or — for a type with no spawn weight — only as
 * the garrison of the structures that post it, or only in the dungeons
 * that hold it.
 */
export function describeMobSpawn(definition: MobTypeDefinition): WikiStat {
  if (definition.spawn_weight <= 0 && isTutorialMobType(definition.mob_type_id)) {
    return {
      label: "Stands in",
      value: `The ${TUTORIAL_WORLD_NAME}'s training yard`,
      hint: `Never a random spawn: posted for new characters to train on, and stood back up ${formatSeconds(TUTORIAL_DUMMY_RESPAWN_SECONDS)} after it is knocked down`,
    };
  }
  const structures = listStructuresGarrisonedBy(definition.mob_type_id);
  if (definition.spawn_weight <= 0 && structures.length > 0) {
    return {
      label: "Spawns at",
      value: structures.map((structure) => structure.display_name).join(", "),
      hint: "Never a random spawn: only appears to guard these structures",
    };
  }
  const dungeons = listDungeonsHolding(definition.mob_type_id);
  if (definition.spawn_weight <= 0 && dungeons.length > 0) {
    return {
      label: "Lurks in",
      value: dungeons.map((dungeon) => dungeon.display_name).join(", "),
      hint: "Never a random spawn: only met in these dungeons",
    };
  }
  const light: string = MOB_SPAWN_LIGHT_LABELS[definition.spawns_in].toLowerCase();
  const cap: string =
    typeof definition.max_per_world === "number"
      ? `; never more than ${definition.max_per_world} in a world at once`
      : "";
  const where: string = definition.spawn_terrain ? " on its own ground" : "";
  return {
    label: "Spawn share",
    value: `${formatNumber(mobSpawnShare(definition) * 100, 0)}%`,
    hint: `Of the mobs that spawn ${light}${where} (spawn weight ${definition.spawn_weight})${cap}`,
  };
}

/**
 * The dungeons a mob also turns up in, beside wherever else it spawns
 * (null for a mob no dungeon holds, and for a dungeon-only one, whose
 * spawn row already names them).
 */
export function describeMobDungeons(definition: MobTypeDefinition): WikiStat | null {
  const dungeons = listDungeonsHolding(definition.mob_type_id);
  if (dungeons.length === 0 || describeMobSpawn(definition).label === "Lurks in") {
    return null;
  }
  return {
    label: "Dungeons",
    value: dungeons.map((dungeon) => dungeon.display_name).join(", "),
    hint: "Also lurks in these dungeons",
  };
}

/** Whether the tutorial posts this mob type (its training dummies). */
export function isTutorialMobType(mob_type_id: MobTypeId): boolean {
  return getTutorialLayout().dummies.some((spawn) => spawn.mob_type_id === mob_type_id);
}

/** The mob types only ever met in a dungeon (for the mob page). */
export function listDungeonOnlyMobTypes(): MobTypeDefinition[] {
  return listMobTypeDefinitions().filter(
    (definition) => describeMobSpawn(definition).label === "Lurks in",
  );
}

/** How a ranged mob keeps its distance: backing off, or (a boss) holding its ground. */
function describeRangedFooting(keep_distance: number): string {
  return keep_distance > 0
    ? `backs off from anyone closer than ${formatDistance(keep_distance)}`
    : "never gives ground";
}

/** How a hostile mob fights: its damage, reach and what draws it. */
function describeHostileMob(definition: MobTypeDefinition): WikiStat[] {
  const ranged = definition.ranged_attack;
  const melee = ranged?.melee;
  return [
    {
      label: ranged ? "Projectile damage" : "Attack damage",
      value: String(definition.attack_damage),
      hint: `${formatNumber(mobDamagePerSecond(definition))} per second while in range`,
    },
    ranged
      ? {
          label: "Ranged attack",
          value: `${getSpellDefinition(ranged.spell_id).display_name} projectile`,
          hint: `Fires from up to ${formatDistance(definition.attack_range)} away every ${formatSeconds(definition.attack_cooldown_seconds)}, and ${describeRangedFooting(ranged.keep_distance)}`,
        }
      : {
          label: "Attack range",
          value: formatDistance(definition.attack_range),
          hint: `Attacks every ${formatSeconds(definition.attack_cooldown_seconds)}`,
        },
    ...(melee
      ? [
          {
            label: "Melee damage",
            value: String(melee.damage),
            hint: `Swings instead of firing at anyone within ${formatDistance(melee.range)}`,
          },
        ]
      : []),
    {
      label: "Aggro radius",
      value: formatDistance(definition.aggro_radius),
      hint: "Come this close and it starts chasing you",
    },
    { label: "Chase speed", value: formatSpeed(definition.move_speed) },
  ];
}

/** How a passive mob behaves: it never fights, only runs (or, staked down, takes it). */
function describePassiveMob(definition: MobTypeDefinition): WikiStat[] {
  if (definition.stationary) {
    return [
      {
        label: "Temperament",
        value: "Training target",
        hint: "Never moves and never fights back — no blow or spell knocks it from its post",
      },
    ];
  }
  return [
    {
      label: "Temperament",
      value: "Passive",
      hint: `Never attacks: hurt it and it runs from you for ${formatSeconds(MOB_FLEE_SECONDS)}`,
    },
    {
      label: "Flee speed",
      value: formatSpeed(definition.move_speed),
      hint: "Faster than you walk, slower than you sprint — or loose an arrow",
    },
  ];
}

/** The stats the wiki shows for a mob type, straight from the registry. */
export function buildMobWikiStats(definition: MobTypeDefinition): WikiStat[] {
  const loot: WikiStat | null = describeMobLoot(definition);
  const variants: WikiStat | null = describeMobVariants(definition);
  const ground: WikiStat | null = describeMobSpawnGround(definition);
  const dungeons: WikiStat | null = describeMobDungeons(definition);
  return [
    { label: "Health", value: String(definition.max_health) },
    ...(definition.temperament === "passive"
      ? describePassiveMob(definition)
      : describeHostileMob(definition)),
    ...(definition.stationary ? [] : [{
      label: "Wander speed",
      value: formatSpeed(definition.wander_speed),
      hint:
        definition.wander_idle_chance > 0
          ? `While nobody has its attention; it ${definition.temperament === "passive" ? "stops to graze" : "stands still"} ${formatNumber(definition.wander_idle_chance * 100, 0)}% of the time`
          : "While nobody has its attention",
    }]),
    {
      label: "Hit radius",
      value: formatDistance(definition.hit_radius),
      hint: "How wide a target it is for swings and projectiles",
    },
    ...(definition.spawn_weight > 0
      ? [{ label: "Comes out", value: MOB_SPAWN_LIGHT_LABELS[definition.spawns_in] }]
      : []),
    ...(ground ? [ground] : []),
    describeMobSpawn(definition),
    ...(dungeons ? [dungeons] : []),
    ...(variants ? [variants] : []),
    ...(loot ? [loot] : []),
    ...describeMobFleece(definition),
  ];
}

/** Anchor id for a mob's entry, so other pages can link straight to it. */
export function mobWikiAnchorId(mob_type_id: MobTypeId): string {
  return `mob-${mob_type_id}`;
}

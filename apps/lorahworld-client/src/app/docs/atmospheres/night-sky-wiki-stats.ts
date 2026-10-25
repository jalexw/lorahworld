// night-sky-wiki-stats.ts
//
// What the atmospheres page says about the night sky: the moon's cycle and
// phases, blood moons and what they (and ordinary full moons) do to the
// night's monsters, shooting stars and meteor shower nights, and the
// aurora — every number read from the shared constants, so the page stays
// true when they change.

import {
  BLOOD_MOON_EVERY_FULL_MOONS,
  BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER,
  FULL_MOON_MONSTER_SPAWN_MULTIPLIER,
  MOON_CYCLE_DAYS,
  MOON_PHASE_NAMES,
  getMoonPhaseDisplayName,
} from "@lorahworld/common/Atmosphere";
import {
  MAX_HOSTILE_MOBS_PER_WORLD,
  getMoonlitMobPopulationCaps,
  getMoonlitMobSpawnIntervalSeconds,
} from "@lorahworld/common/Combat";
import {
  METEOR_SHOWER_NIGHTS_ONE_IN,
  METEOR_SHOWER_RATE_MULTIPLIER,
  SHOOTING_STARS_PER_MINUTE,
} from "@/game/world/atmosphere/night-sky/meteor-showers";
import { formatSeconds } from "@/components/docs/stat-formatting";
import type { WikiStat } from "@/components/docs/wiki-stat-list";

/** Anchor id for the night sky section. */
export const NIGHT_SKY_WIKI_ANCHOR_ID = "night-sky" as const satisfies string;

/** The moon's phases in order, as display names. */
export function describeMoonPhases(): string {
  return MOON_PHASE_NAMES.map((name) => getMoonPhaseDisplayName(name)).join(" → ");
}

/** What a moon multiplier does to the night's monsters, in words. */
export function describeMoonlitMonsters(moon_multiplier: number): string {
  const cap: number = getMoonlitMobPopulationCaps(moon_multiplier).hostile;
  const interval: number = getMoonlitMobSpawnIntervalSeconds(moon_multiplier);
  return `Up to ${cap} monsters (usually ${MAX_HOSTILE_MOBS_PER_WORLD}), one every ${formatSeconds(interval)}`;
}

/** The night sky section's stats. */
export function buildNightSkyWikiStats(): WikiStat[] {
  return [
    {
      label: "Moon cycle",
      value: `${MOON_CYCLE_DAYS} in-game days`,
      hint: `From new moon to full and back: ${describeMoonPhases()}. Every world's moon runs off its own clock, so everyone in a world sees the same moon; a new world's first night has a full moon`,
    },
    {
      label: "Blood moon",
      value: `About one full moon in ${BLOOD_MOON_EVERY_FULL_MOONS}`,
      hint: "The full moon rises deep red and stains the night sky with it",
    },
    {
      label: "Monsters under a blood moon",
      value: describeMoonlitMonsters(BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER),
      hint: `${BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER}× the monsters, all night from sunset to sunrise and whatever the weather — wherever the sky has a moon`,
    },
    {
      label: "Monsters under a full moon",
      value: describeMoonlitMonsters(FULL_MOON_MONSTER_SPAWN_MULTIPLIER),
      hint: "On a clear night an ordinary full moon's light keeps a few of them in; cloud and rain hide it, and fog lets through only some",
    },
    {
      label: "Shooting stars",
      value: `${SHOOTING_STARS_PER_MINUTE} a minute`,
      hint: "On clear, dark nights; every player in a world sees the same ones",
    },
    {
      label: "Meteor showers",
      value: `About one night in ${METEOR_SHOWER_NIGHTS_ONE_IN}`,
      hint: `${METEOR_SHOWER_RATE_MULTIPLIER}× the shooting stars, all streaking out from one point in the sky`,
    },
    {
      label: "Aurora",
      value: "Over snow and ice",
      hint: "Green and violet curtains shimmer over the northern horizon on clear nights while you stand on snow or ice — livelier some nights than others",
    },
  ];
}

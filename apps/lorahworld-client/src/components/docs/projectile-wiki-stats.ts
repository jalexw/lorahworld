// projectile-wiki-stats.ts
//
// The rows of a projectile spell's wiki entry: how many fly and how, how
// fast and how far, how close one must pass, and what rides on a hit — the
// debuffs it lays, the life it drains, the mobs a buffing orb flies past.

import {
  getSpellProjectileCount,
  type SpellProjectileConfig,
} from "@lorahworld/common/Combat";
import type { WikiStat } from "./wiki-stat-list";
import { formatDistance, formatSeconds, formatSpeed } from "./stat-formatting";
import { describeStatusEffectGrants } from "./status-effect-wiki-stats";

/**
 * How far a projectile can travel before it fizzles out: it flies in a
 * straight line at a constant speed for its whole lifetime.
 */
export function projectileRange(projectile: SpellProjectileConfig): number {
  return projectile.speed * projectile.lifetime_seconds;
}

/** What a projectile's impact is called in a hint: its damage, healing or effects. */
function describeImpactPayload(projectile: SpellProjectileConfig): string {
  switch (projectile.impact.kind) {
    case "damage":
      return "damage";
    case "heal":
      return "healing";
    case "buff":
      return "effects";
  }
}

const HIT_RADIUS_HINTS: Record<SpellProjectileConfig["impact"]["kind"], string> = {
  damage: "How close the projectile must pass to connect",
  heal: "How close the orb must pass to mend something — a mob counts, and the caster never does",
  buff: "How close the orb must pass to a player to reach them",
};

export function buildProjectileWikiStats(projectile: SpellProjectileConfig): WikiStat[] {
  const stats: WikiStat[] = [];
  const count: number = getSpellProjectileCount(projectile);
  if (count > 1) {
    stats.push({
      label: "Projectiles",
      value: `${count} in a fan`,
      hint: `Spread across ${Math.round(((projectile.spread_radians ?? 0) * 180) / Math.PI)}° of aim, each carrying the full ${describeImpactPayload(projectile)}`,
    });
  }
  if ((projectile.gravity ?? 0) > 0) {
    stats.push({
      label: "Flight",
      value: "Arcs",
      hint: "Falls under its own weight like an arrow: aim high to throw it far",
    });
  }
  stats.push(
    { label: "Projectile speed", value: formatSpeed(projectile.speed) },
    {
      label: "Range",
      value: formatDistance(projectileRange(projectile)),
      hint: `Fizzles out after ${formatSeconds(projectile.lifetime_seconds)}`,
    },
    {
      label: "Hit radius",
      value: formatDistance(projectile.hit_radius),
      hint: HIT_RADIUS_HINTS[projectile.impact.kind],
    },
  );
  const { impact } = projectile;
  if (impact.kind === "damage" && impact.effects && impact.effects.length > 0) {
    stats.push({
      label: "On a mob struck",
      value: describeStatusEffectGrants(impact.effects),
      hint: "Laid on a mob it wounds but does not kill; a player struck is only wounded",
    });
  }
  if (impact.kind === "damage" && impact.drain) {
    stats.push({
      label: "Drains",
      value: `${Math.round(impact.drain * 100)}% of the damage`,
      hint: "Returned to the caster as healing — trains the school by the health restored",
    });
  }
  if (impact.kind === "buff") {
    stats.push({
      label: "Passes through",
      value: "Mobs",
      hint: "Flies through mobs to the first player it reaches — never its caster — and lays its effects on them",
    });
  }
  return stats;
}

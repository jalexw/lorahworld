// spell-effect-wiki-stats.ts
//
// The rows of a spell's wiki entry that depend on what its cast does (its
// `effect` kind): how a projectile flies and what rides on it, how far an
// aura reaches, where a strike lands and how wide, whom a self-cast reaches.
// The rows every spell shares are `spell-wiki-stats.ts`.

import {
  getSpellProjectileCount,
  type SpellDefinition,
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

function buildProjectileWikiStats(projectile: SpellProjectileConfig): WikiStat[] {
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
  if (impact.kind === "buff") {
    stats.push({
      label: "Passes through",
      value: "Mobs",
      hint: "Flies through mobs to the first player it reaches — never its caster — and lays its effects on them",
    });
  }
  return stats;
}

/** The rows for what a spell's cast does, by its effect kind. */
export function buildSpellEffectWikiStats(spell: SpellDefinition): WikiStat[] {
  const { effect } = spell;
  switch (effect.kind) {
    case "projectile":
      return buildProjectileWikiStats(effect);
    case "flower_field":
      return [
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
      ];
    case "self_heal":
    case "self_regen":
      return [
        {
          label: "Target",
          value: "The caster",
          hint: "Cannot be cast at full health; healing past the maximum is lost",
        },
      ];
    case "self_buff":
      return [
        {
          label: "Target",
          value: "The caster",
          hint: "Casting it again while it lasts refreshes it: the later end and the stronger effect win",
        },
      ];
    case "aura_buff":
      return [
        {
          label: "Aura radius",
          value: formatDistance(effect.radius),
          hint: "The caster and every other living player this close (feet to feet) gets every effect at once",
        },
      ];
    case "aura_heal":
      return [
        {
          label: "Aura radius",
          value: formatDistance(effect.radius),
          hint: "The caster and every other living player this close is mended, stacking with food's healing. Cannot be cast when nobody in reach is hurt",
        },
      ];
    case "area_strike":
      return [
        effect.target === "aim"
          ? {
              label: "Strikes",
              value: "Where you aim",
              hint: "The first mob, wall or ground along the aim within its range, dropped to the floor below it",
            }
          : {
              label: "Strikes",
              value: "Around you",
              hint: "Centred on the caster's own feet",
            },
        ...(effect.target === "aim"
          ? [
              {
                label: "Range",
                value: formatDistance(effect.range),
                hint: "Aimed further, or at the open sky, it lands this far along the aim",
              },
            ]
          : []),
        {
          label: "Strike radius",
          value: formatDistance(effect.radius),
          hint: "Every mob this close to the point is struck at once; players never are",
        },
        ...(effect.effects && effect.effects.length > 0
          ? [
              {
                label: "On every mob struck",
                value: describeStatusEffectGrants(effect.effects),
                hint: "Laid on the mobs that survive the blow",
              },
            ]
          : []),
      ];
  }
}

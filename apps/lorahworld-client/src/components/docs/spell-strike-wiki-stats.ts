// spell-strike-wiki-stats.ts
//
// The wiki rows of the spells that strike mobs without a projectile: an
// area strike round a point (and the mobs it throws back or drags in), a
// bolt chaining from mob to mob, a breath or wave in a cone in front of
// the caster, and a blink — with the mobs a storm step cuts through on its
// way.

import type {
  SpellAreaStrikeConfig,
  SpellBlinkConfig,
  SpellChainStrikeConfig,
  SpellConeStrikeConfig,
} from "@lorahworld/common/Combat";
import type { WikiStat } from "./wiki-stat-list";
import { formatDistance, formatNumber, formatRadiansAsDegrees } from "./stat-formatting";
import {
  AIMED_POINT_HINT,
  buildMobShoveWikiStats,
  buildSpellTargetWikiStats,
  buildStruckMobEffectsWikiStats,
} from "./spell-target-wiki-stats";

export function buildAreaStrikeWikiStats(effect: SpellAreaStrikeConfig): WikiStat[] {
  return [
    ...buildSpellTargetWikiStats(effect.target, effect.range, {
      label: "Strikes",
      aimed_hint: AIMED_POINT_HINT,
      at_caster: { value: "Around you", hint: "Centred on the caster's own feet" },
      range_verb: "it lands",
    }),
    {
      label: "Strike radius",
      value: formatDistance(effect.radius),
      hint: "Every mob this close to the point is struck at once; players never are",
    },
    ...buildStruckMobEffectsWikiStats(effect.effects, "Laid on the mobs that survive the blow"),
    ...buildMobShoveWikiStats(
      "Knockback",
      effect.knockback,
      "Every mob left standing is thrown this far back from the point — a wall stops it short",
    ),
    ...buildMobShoveWikiStats(
      "Pull",
      effect.pull,
      "Every mob left standing is dragged this far in towards the point — never past it, and a wall holds it back",
    ),
  ];
}

export function buildChainStrikeWikiStats(effect: SpellChainStrikeConfig): WikiStat[] {
  return [
    {
      label: "Range",
      value: formatDistance(effect.range),
      hint: "The first mob along the aim this close; cannot be cast with none in reach",
    },
    {
      label: "Leaps",
      value: `Up to ${effect.jumps} more`,
      hint: `To the nearest mob not yet struck within ${formatDistance(effect.jump_radius)} of the last, in sight of it`,
    },
    {
      label: "Each leap",
      value: `${Math.round(effect.falloff * 100)}% of the hit before`,
      hint: "Mobs only — a player is never struck",
    },
    ...buildStruckMobEffectsWikiStats(effect.effects, "Laid on the mobs that survive the bolt"),
  ];
}

export function buildConeStrikeWikiStats(effect: SpellConeStrikeConfig): WikiStat[] {
  return [
    {
      label: "Strikes",
      value: "In front of you",
      hint: "A cone opening out from the caster's chest along the aim — a wall shelters what stands behind it. Loosed, and paid for, whether or not anything stands in it",
    },
    {
      label: "Range",
      value: formatDistance(effect.range),
      hint: "How far out from the caster the cone reaches",
    },
    {
      label: "Cone width",
      value: formatRadiansAsDegrees(effect.half_angle_radians * 2),
      hint: `Every mob up to ${formatRadiansAsDegrees(effect.half_angle_radians)} off the aim either way — its own size forgiving the edge — is struck at once; players never are`,
    },
    ...buildStruckMobEffectsWikiStats(effect.effects, "Laid on the mobs that survive the blast"),
    ...buildMobShoveWikiStats(
      "Knockback",
      effect.knockback,
      "Every mob left standing is thrown this far back away from the caster — a wall stops it short",
    ),
  ];
}

export function buildBlinkWikiStats(effect: SpellBlinkConfig): WikiStat[] {
  const travels: WikiStat = {
    label: "Travels",
    value: "Level along the aim",
    hint: "Carried there the way you would walk: a wall stops you short, a step is climbed, a drop leaves you to fall",
  };
  const { strike } = effect;
  if (!strike) {
    return [travels];
  }
  return [
    travels,
    {
      label: "Distance",
      value: `Up to ${formatNumber(effect.distance)} blocks`,
      hint: "How far along the aim the caster streaks, striking on the way",
    },
    {
      label: "Path radius",
      value: formatDistance(strike.radius),
      hint: "Every mob this close to the line you streak along is struck once on the way; players never are",
    },
    ...buildStruckMobEffectsWikiStats(strike.effects, "Laid on the mobs that survive the strike"),
  ];
}

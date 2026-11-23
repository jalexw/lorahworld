// spell-target-wiki-stats.ts
//
// Rows several spell kinds share on the wiki: where a spell lands — where
// the caster aims (with its range) or round their own feet — and the
// debuffs it leaves on the mobs it strikes. Area strikes, lingering zones
// and barrages from the sky all find their point the same way.

import type { IStatusEffectGrant } from "@lorahworld/common/StatusEffects";
import type { WikiStat } from "./wiki-stat-list";
import { formatDistance } from "./stat-formatting";
import { describeStatusEffectGrants } from "./status-effect-wiki-stats";

/** How one kind of spell words where it lands. */
export interface ISpellTargetWording {
  /** The row's label: "Strikes", "Laid", "Falls". */
  label: string;
  /** The hint for a spell landing where the caster aims. */
  aimed_hint: string;
  /** The value and hint for one centred on the caster (omit when a kind is always aimed). */
  at_caster?: { value: string; hint: string };
  /** How the range row ends: "it lands", "it is laid". */
  range_verb: string;
}

/**
 * The rows for where a spell lands: "Where you aim" and how far along the
 * aim it reaches, or round the caster's own feet (no range).
 */
export function buildSpellTargetWikiStats(
  target: "aim" | "caster",
  range: number,
  wording: ISpellTargetWording,
): WikiStat[] {
  if (target === "caster" && wording.at_caster) {
    return [{ label: wording.label, ...wording.at_caster }];
  }
  return [
    { label: wording.label, value: "Where you aim", hint: wording.aimed_hint },
    {
      label: "Range",
      value: formatDistance(range),
      hint: `Aimed further, or at the open sky, ${wording.range_verb} this far along the aim`,
    },
  ];
}

/** "The first mob, wall or ground along the aim within its range, dropped to the floor below it". */
export const AIMED_POINT_HINT =
  "The first mob, wall or ground along the aim within its range, dropped to the floor below it" as const satisfies string;

/**
 * The debuffs a spell lays on every mob it strikes, as one row — none when
 * it lays nothing.
 */
export function buildStruckMobEffectsWikiStats(
  effects: readonly IStatusEffectGrant[] | undefined,
  hint: string,
  label: string = "On every mob struck",
): WikiStat[] {
  return effects && effects.length > 0
    ? [{ label, value: describeStatusEffectGrants(effects), hint }]
    : [];
}

/** A throw back (or a drag in) of the mobs left standing, as one row — none without it. */
export function buildMobShoveWikiStats(
  label: "Knockback" | "Pull",
  distance: number | undefined,
  hint: string,
): WikiStat[] {
  return distance ? [{ label, value: formatDistance(distance), hint }] : [];
}

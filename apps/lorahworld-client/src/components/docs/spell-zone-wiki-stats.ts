// spell-zone-wiki-stats.ts
//
// The wiki rows of a lingering zone (`kind: "zone"` — Wildfire, Quicksand,
// Sacred Grove): where it is laid, how wide, how long it lasts and how
// often it pulses, and what each pulse leaves on the mobs inside — or
// mends in the players standing in it.

import type { SpellZoneConfig } from "@lorahworld/common/Combat";
import type { WikiStat } from "./wiki-stat-list";
import { formatDistance, formatNumber, formatSeconds } from "./stat-formatting";
import {
  AIMED_POINT_HINT,
  buildSpellTargetWikiStats,
  buildStruckMobEffectsWikiStats,
} from "./spell-target-wiki-stats";

/**
 * How many times a zone pulses in all: the first the moment it is laid,
 * then every `pulse_seconds` until its time is up (none on the last instant).
 */
export function countSpellZonePulses(zone: Pick<SpellZoneConfig, "duration_seconds" | "pulse_seconds">): number {
  return Math.max(1, Math.ceil(zone.duration_seconds / zone.pulse_seconds - 1e-9));
}

/** Whether a zone wounds mobs (damage or debuffs), mends players, or both. */
function describeZoneReach(zone: SpellZoneConfig): string {
  const strikes: boolean = !!zone.damage || (zone.effects?.length ?? 0) > 0;
  if (strikes && zone.heal) {
    return "Every mob this close to its heart is struck, and every living player standing in it mended, at each pulse";
  }
  return zone.heal
    ? "Every living player standing this close to its heart is mended at each pulse; mobs are never healed"
    : "Every mob this close to its heart is struck at each pulse; players never are";
}

export function buildZoneWikiStats(zone: SpellZoneConfig): WikiStat[] {
  const pulses: number = countSpellZonePulses(zone);
  return [
    ...buildSpellTargetWikiStats(zone.target, zone.range, {
      label: "Laid",
      aimed_hint: `${AIMED_POINT_HINT}; it stays where it was laid`,
      at_caster: {
        value: "At your feet",
        hint: "Centred on the caster's own feet, and left there when they move on",
      },
      range_verb: "it is laid",
    }),
    { label: "Zone radius", value: formatDistance(zone.radius), hint: describeZoneReach(zone) },
    {
      label: "Lasts",
      value: formatSeconds(zone.duration_seconds),
      hint: "It outlasts its caster falling, but goes with them when they leave the world",
    },
    {
      label: "Pulses",
      value: `Every ${formatSeconds(zone.pulse_seconds)}`,
      hint: `${pulses} pulse${pulses === 1 ? "" : "s"} in all, the first the moment it is laid; the caster's stat and skills are fixed into it then`,
    },
    ...buildStruckMobEffectsWikiStats(
      zone.effects,
      "Laid afresh at every pulse on the mobs that survive it, so it holds while they stay inside",
      "On every mob inside",
    ),
    // A zone that wounds and mends quotes its damage as its power; its healing here
    ...(zone.heal && zone.damage
      ? [
          {
            label: "Healing per pulse, each",
            value: formatNumber(zone.heal),
            hint: "To every living player standing in it",
          },
        ]
      : []),
  ];
}

// spell-effect-wiki-stats.ts
//
// The rows of a spell's wiki entry that depend on what its cast does (its
// `effect` kind): how a projectile flies and what rides on it, how far an
// aura reaches, where a strike lands and how wide, whom a self-cast reaches.
// The rows every spell shares are `spell-wiki-stats.ts`; a projectile's
// and a barrage's own are `projectile-wiki-stats.ts`, the strikes' (round a
// point, chained, in a cone, along a blink) `spell-strike-wiki-stats.ts`
// and a lingering zone's `spell-zone-wiki-stats.ts`.

import type { SpellDefinition } from "@lorahworld/common/Combat";
import type { WikiStat } from "./wiki-stat-list";
import { formatDistance } from "./stat-formatting";
import { buildProjectileWikiStats, buildSkyBarrageWikiStats } from "./projectile-wiki-stats";
import {
  buildAreaStrikeWikiStats,
  buildBlinkWikiStats,
  buildChainStrikeWikiStats,
  buildConeStrikeWikiStats,
} from "./spell-strike-wiki-stats";
import { buildZoneWikiStats } from "./spell-zone-wiki-stats";

export { projectileRange } from "./projectile-wiki-stats";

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
          hint: "The caster and every living member of their party this close (feet to feet) gets every effect at once",
        },
      ];
    case "aura_heal":
      return [
        {
          label: "Aura radius",
          value: formatDistance(effect.radius),
          hint: "The caster and every living member of their party this close is mended, stacking with food's healing. Cannot be cast when nobody in reach is hurt",
        },
      ];
    case "area_strike":
      return buildAreaStrikeWikiStats(effect);
    case "chain_strike":
      return buildChainStrikeWikiStats(effect);
    case "cone_strike":
      return buildConeStrikeWikiStats(effect);
    case "blink":
      return buildBlinkWikiStats(effect);
    case "zone":
      return buildZoneWikiStats(effect);
    case "sky_barrage":
      return buildSkyBarrageWikiStats(effect);
    case "grow_crops":
      return [
        {
          label: "Radius",
          value: formatDistance(effect.radius),
          hint: "Every crop and bee hive this close to the caster grows; cannot be cast with nothing to grow in reach",
        },
        {
          label: "Growth",
          value: `${effect.stages} stage${effect.stages === 1 ? "" : "s"}`,
          hint: "Never past ripe or full",
        },
      ];
  }
}

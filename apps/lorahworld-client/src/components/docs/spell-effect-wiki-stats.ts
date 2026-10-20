// spell-effect-wiki-stats.ts
//
// The rows of a spell's wiki entry that depend on what its cast does (its
// `effect` kind): how a projectile flies and what rides on it, how far an
// aura reaches, where a strike lands and how wide, whom a self-cast reaches.
// The rows every spell shares are `spell-wiki-stats.ts`; a projectile's
// own are `projectile-wiki-stats.ts`.

import type { SpellDefinition } from "@lorahworld/common/Combat";
import type { WikiStat } from "./wiki-stat-list";
import { formatDistance } from "./stat-formatting";
import { describeStatusEffectGrants } from "./status-effect-wiki-stats";
import { buildProjectileWikiStats } from "./projectile-wiki-stats";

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
        ...(effect.knockback
          ? [
              {
                label: "Knockback",
                value: formatDistance(effect.knockback),
                hint: "Every mob left standing is thrown this far back from the point — a wall stops it short",
              },
            ]
          : []),
      ];
    case "chain_strike":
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
        ...(effect.effects && effect.effects.length > 0
          ? [
              {
                label: "On every mob struck",
                value: describeStatusEffectGrants(effect.effects),
                hint: "Laid on the mobs that survive the bolt",
              },
            ]
          : []),
      ];
    case "blink":
      return [
        {
          label: "Travels",
          value: "Level along the aim",
          hint: "Carried there the way you would walk: a wall stops you short, a step is climbed, a drop leaves you to fall",
        },
      ];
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

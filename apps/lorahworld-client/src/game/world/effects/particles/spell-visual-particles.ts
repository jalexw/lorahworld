// spell-visual-particles.ts
//
// The particles every spell that works without a projectile sheds as it
// takes effect, beside its visual (`spells/`): motes lifting round a buff,
// a ring of light rising off an aura, sparks off lightning, embers and
// soot over an eruption, spray round a whirlpool, dust swirling up a
// tornado, a quake's dust and flying stones, frost on a nova, a breath's
// flame filling its cone, a zone's flames or sand or petals for as long as
// it lasts, starlight gathering in a rift... — tinted by the spell's own
// colours (`main` / `accent`). Each visual kind has its default; a spell
// with a flavour of its own (embers for Inner Fire, leaves for Verdant
// Growth, petals for the Flower Field) lists its bursts here instead.

import type { SpellId } from "@lorahworld/common/Combat";
import type { SpellVisualKind } from "@/game/world/effects/spells/spell-effect-visuals";
import type { IParticleBurst } from "./particle-bursts";

type TBursts = readonly IParticleBurst[];

/** What each kind of spell visual sheds when no spell names its own. */
export const SPELL_VISUAL_PARTICLES: Record<SpellVisualKind, TBursts> = {
  sparkle: [
    { recipe: "mote", count: 18, shape: "sphere", radius: 0.6, lift: 1, motion: "rise", speed: [0.4, 1.2] },
    { recipe: "glitter", count: 10, shape: "sphere", radius: 0.8, lift: 1, motion: "burst", speed: [0.5, 1.5] },
  ],
  aura_ring: [
    { recipe: "mote", count: 40, shape: "ring", radius_share: 1, radius: 0.5, motion: "rise", speed: [0.6, 1.4], over_seconds: 0.6 },
    { recipe: "glitter", count: 16, shape: "ring", radius_share: 0.7, motion: "outward", speed: [1, 2] },
  ],
  lightning: [
    { recipe: "palette_spark", count: 40, shape: "point", lift: 0.2, motion: "burst", speed: [4, 9] },
    { recipe: "glitter", count: 20, shape: "disc", radius_share: 0.6, motion: "rise", speed: [1, 3] },
    { recipe: "smoke", count: 8, shape: "disc", radius_share: 0.4, motion: "rise", speed: [0.4, 1], over_seconds: 0.4 },
  ],
  flame_eruption: [
    { recipe: "flame", count: 60, shape: "disc", radius_share: 1, motion: "rise", speed: [1.5, 3.5], over_seconds: 0.8 },
    { recipe: "ember", count: 50, shape: "disc", radius_share: 1, motion: "rise", speed: [1.5, 3.5], over_seconds: 1 },
    { recipe: "smoke", count: 18, shape: "disc", radius_share: 0.8, lift: 1, motion: "rise", speed: [0.5, 1.2], over_seconds: 1 },
  ],
  whirlpool: [
    { recipe: "spray", count: 50, shape: "ring", radius_share: 1, motion: "swirl", speed: [2, 4], over_seconds: 1 },
    { recipe: "droplet", count: 24, shape: "disc", radius_share: 0.7, motion: "rise", speed: [2, 4], over_seconds: 0.8 },
  ],
  tornado: [
    { recipe: "dust", count: 34, shape: "disc", radius_share: 0.6, motion: "swirl", speed: [2, 4], over_seconds: 1.2 },
    { recipe: "wisp", count: 30, shape: "disc", radius_share: 0.5, motion: "swirl", speed: [3, 5], over_seconds: 1.2 },
    { recipe: "leaf", count: 10, shape: "disc", radius_share: 0.8, motion: "swirl", speed: [2, 4], over_seconds: 1 },
  ],
  shockwave: [
    { recipe: "dust", count: 46, shape: "ring", radius_share: 0.9, motion: "outward", speed: [2, 4], over_seconds: 0.6 },
    { recipe: "grit", count: 30, shape: "disc", radius_share: 1, motion: "rise", speed: [3, 5], over_seconds: 0.5 },
  ],
  frost_ring: [
    { recipe: "frost", count: 50, shape: "ring", radius_share: 1, motion: "outward", speed: [1, 3], over_seconds: 0.4 },
    { recipe: "steam", count: 14, shape: "disc", radius_share: 0.8, motion: "rise", speed: [0.3, 0.8] },
  ],
  snowfall: [
    { recipe: "frost", count: 40, shape: "disc", radius_share: 1, lift: 0.2, motion: "rise", speed: [0.2, 0.6], over_seconds: 1.2 },
    { recipe: "steam", count: 10, shape: "disc", radius_share: 0.8, motion: "outward", speed: [0.5, 1], over_seconds: 1 },
  ],
  chain_bolt: [
    { recipe: "palette_spark", count: 30, shape: "path", motion: "burst", speed: [2, 5] },
    { recipe: "glitter", count: 14, shape: "path", motion: "still", speed: [0, 0.4] },
  ],
  blink: [
    { recipe: "palette_spark", count: 18, shape: "path", motion: "burst", speed: [1, 3] },
    { recipe: "glitter", count: 18, shape: "path", motion: "still", speed: [0, 0.3] },
  ],
  cone_blast: [
    { recipe: "palette_spark", count: 50, shape: "cone", radius_share: 1, motion: "along", speed: [4, 8], over_seconds: 0.35 },
    { recipe: "wisp", count: 20, shape: "cone", radius_share: 1, motion: "along", speed: [2, 4], over_seconds: 0.35 },
  ],
  ground_crack: [
    { recipe: "grit", count: 40, shape: "path", motion: "rise", speed: [3, 6], over_seconds: 0.45 },
    { recipe: "dust", count: 30, shape: "path", motion: "rise", speed: [0.8, 2], over_seconds: 0.6 },
  ],
  ground_zone: [
    { recipe: "mote", count: 90, shape: "disc", radius_share: 1, motion: "rise", speed: [0.5, 1.2], over_seconds: "effect" },
  ],
  sky_rift: [
    { recipe: "glitter", count: 50, shape: "disc", radius_share: 1, lift: 11, motion: "still", speed: [0, 0.5], over_seconds: 1.5 },
  ],
  gravity_well: [
    { recipe: "mote", count: 60, shape: "ring", radius_share: 1, lift: 0.6, motion: "inward", speed: [3, 6], over_seconds: 0.9 },
    { recipe: "shadow", count: 30, shape: "ring", radius_share: 0.9, lift: 0.4, motion: "inward", speed: [2, 4], over_seconds: 0.9 },
    { recipe: "palette_spark", count: 20, shape: "point", lift: 0.8, motion: "burst", speed: [1, 3] },
  ],
  root_burst: [
    { recipe: "leaf", count: 30, shape: "disc", radius_share: 1, motion: "rise", speed: [2, 4], over_seconds: 0.4 },
    { recipe: "dust", count: 24, shape: "disc", radius_share: 1, motion: "rise", speed: [0.6, 1.5], over_seconds: 0.4 },
    { recipe: "mote", count: 20, shape: "disc", radius_share: 0.8, motion: "rise", speed: [0.5, 1] },
  ],
};

/** Spells with a flavour of their own, in place of their visual kind's default. */
export const SPELL_PARTICLE_OVERRIDES: Partial<Record<SpellId, TBursts>> = {
  // Fire: an inner fire's embers, a flame ward's ring of fire
  inner_fire: [
    { recipe: "ember", count: 30, shape: "sphere", radius: 0.5, lift: 1, motion: "rise", speed: [0.6, 1.6] },
    { recipe: "flame", count: 10, shape: "disc", radius: 0.5, motion: "rise", speed: [1, 2] },
  ],
  flame_ward: [
    { recipe: "flame", count: 24, shape: "ring", radius: 0.8, motion: "swirl", speed: [1, 2] },
    { recipe: "ember", count: 20, shape: "ring", radius: 0.8, motion: "rise", speed: [0.6, 1.4] },
  ],
  dragons_breath: [
    { recipe: "flame", count: 100, shape: "cone", radius_share: 1, motion: "along", speed: [6, 10], over_seconds: 0.45 },
    { recipe: "ember", count: 40, shape: "cone", radius_share: 1, motion: "along", speed: [3, 6], over_seconds: 0.5 },
    { recipe: "smoke", count: 16, shape: "cone", radius_share: 0.8, motion: "rise", speed: [0.6, 1.4], over_seconds: 0.5 },
  ],
  wildfire: [
    { recipe: "flame", count: 480, shape: "disc", radius_share: 1, motion: "rise", speed: [1, 2.5], over_seconds: "effect" },
    { recipe: "ember", count: 200, shape: "disc", radius_share: 1, motion: "rise", speed: [1, 2.5], over_seconds: "effect" },
    { recipe: "smoke", count: 45, shape: "disc", radius_share: 0.8, lift: 1, motion: "rise", speed: [0.4, 1], over_seconds: "effect" },
  ],
  // Water: a party's ripples, the wave's surge
  water_walking: [
    { recipe: "spray", count: 40, shape: "ring", radius_share: 1, motion: "rise", speed: [0.8, 1.6], over_seconds: 0.6 },
    { recipe: "droplet", count: 16, shape: "ring", radius_share: 0.6, motion: "rise", speed: [1.5, 2.5] },
  ],
  tidal_wave: [
    { recipe: "droplet", count: 80, shape: "cone", radius_share: 1, motion: "along", speed: [5, 9], over_seconds: 0.4 },
    { recipe: "spray", count: 60, shape: "cone", radius_share: 1, motion: "along", speed: [4, 7], over_seconds: 0.45 },
    { recipe: "steam", count: 12, shape: "cone", radius_share: 0.8, motion: "rise", speed: [0.4, 1], over_seconds: 0.5 },
  ],
  // Wind: a feather step's wisps, Repulse's blast of air, a storm step's rush
  feather_step: [
    { recipe: "wisp", count: 20, shape: "disc", radius: 0.6, motion: "rise", speed: [0.6, 1.4] },
    { recipe: "glitter", count: 10, shape: "sphere", radius: 0.6, lift: 0.8, motion: "rise", speed: [0.3, 0.8] },
  ],
  repulse: [
    { recipe: "wisp", count: 40, shape: "ring", radius: 0.6, motion: "outward", speed: [5, 9] },
    { recipe: "dust", count: 20, shape: "ring", radius: 0.6, motion: "outward", speed: [3, 5] },
  ],
  storm_step: [
    { recipe: "wisp", count: 50, shape: "path", motion: "along", speed: [2, 5] },
    { recipe: "glitter", count: 24, shape: "path", motion: "burst", speed: [1, 3] },
    { recipe: "dust", count: 12, shape: "path", lift: -1, motion: "rise", speed: [0.5, 1.2] },
  ],
  // Earth: stoneskin's grit, the fissure's split, the quicksand's churning
  stoneskin: [
    { recipe: "grit", count: 20, shape: "sphere", radius: 0.6, lift: 1, motion: "inward", speed: [1, 2] },
    { recipe: "dust", count: 10, shape: "disc", radius: 0.7, motion: "rise", speed: [0.4, 1] },
  ],
  quicksand: [
    { recipe: "sand", count: 240, shape: "disc", radius_share: 1, lift: 0.1, motion: "swirl", speed: [0.6, 1.6], over_seconds: "effect" },
    { recipe: "dust", count: 50, shape: "disc", radius_share: 0.9, motion: "rise", speed: [0.3, 0.8], over_seconds: "effect" },
  ],
  // Life: blossoms, leaves and green light
  flower_field: [
    { recipe: "petal", count: 40, shape: "disc", radius_share: 1, lift: 0.4, motion: "rise", speed: [0.8, 1.8] },
    { recipe: "mote", count: 20, shape: "disc", radius_share: 1, motion: "rise", speed: [0.5, 1.2] },
  ],
  verdant_growth: [
    { recipe: "leaf", count: 30, shape: "disc", radius_share: 1, motion: "rise", speed: [0.8, 1.8] },
    { recipe: "mote", count: 30, shape: "disc", radius_share: 1, motion: "rise", speed: [0.5, 1.2], over_seconds: 0.8 },
  ],
  sanctuary: [
    { recipe: "mote", count: 50, shape: "ring", radius_share: 1, motion: "rise", speed: [0.6, 1.4], over_seconds: 0.8 },
    { recipe: "petal", count: 24, shape: "disc", radius_share: 0.8, lift: 2.5, motion: "fall", speed: [0.2, 0.5], over_seconds: 1 },
  ],
  sacred_grove: [
    { recipe: "mote", count: 160, shape: "disc", radius_share: 1, motion: "rise", speed: [0.4, 1], over_seconds: "effect" },
    { recipe: "petal", count: 110, shape: "disc", radius_share: 1, lift: 3, motion: "fall", speed: [0.2, 0.5], over_seconds: "effect" },
    { recipe: "leaf", count: 30, shape: "disc", radius_share: 1, lift: 3, motion: "fall", speed: [0.2, 0.5], over_seconds: "effect" },
  ],
  // Arcane: concealment's shadow, defensive magic's sparks, starfall's rift
  mana_concealment: [
    { recipe: "shadow", count: 16, shape: "sphere", radius: 0.6, lift: 1, motion: "inward", speed: [0.5, 1.2] },
    { recipe: "mote", count: 12, shape: "sphere", radius: 0.8, lift: 1, motion: "inward", speed: [1, 2] },
  ],
  defensive_magic: [
    { recipe: "palette_spark", count: 28, shape: "sphere", radius: 1, lift: 1, motion: "burst", speed: [0.5, 1.5] },
    { recipe: "glitter", count: 16, shape: "sphere", radius: 1, lift: 1, motion: "still", speed: [0, 0.3] },
  ],
  starfall: [
    { recipe: "star", count: 70, shape: "disc", radius_share: 1, lift: 12, motion: "still", speed: [0, 0.6], over_seconds: 1.5 },
    { recipe: "mote", count: 40, shape: "ring", radius_share: 0.8, lift: 12.5, motion: "swirl", speed: [0.8, 1.6], over_seconds: 1.2 },
  ],
  // Frost: the hail cloud
  hailstorm: [
    { recipe: "steam", count: 40, shape: "disc", radius_share: 1, lift: 10.5, motion: "swirl", speed: [0.4, 1], over_seconds: 1.2 },
    { recipe: "frost", count: 50, shape: "disc", radius_share: 1, lift: 0.1, motion: "rise", speed: [0.3, 0.8], over_seconds: 1.4 },
  ],
  // Enchantment: lumen's glitter, the hymn's golden notes
  lumen: [
    { recipe: "glitter", count: 24, shape: "sphere", radius: 0.5, lift: 1.4, motion: "burst", speed: [0.5, 1.5] },
  ],
  battle_hymn: [
    { recipe: "mote", count: 50, shape: "ring", radius_share: 1, motion: "swirl", speed: [0.8, 1.6], over_seconds: 0.8 },
    { recipe: "glitter", count: 30, shape: "disc", radius_share: 0.8, lift: 1.5, motion: "rise", speed: [0.6, 1.4], over_seconds: 1 },
  ],
};

/** What `spell_id` sheds when its visual of `kind` plays. */
export function getSpellVisualParticles(spell_id: SpellId, kind: SpellVisualKind, own_kind: SpellVisualKind): TBursts {
  const own: TBursts | undefined = kind === own_kind ? SPELL_PARTICLE_OVERRIDES[spell_id] : undefined;
  return own ?? SPELL_VISUAL_PARTICLES[kind];
}

// combat-effect-styles.ts
//
// How each transient combat effect looks (`CombatEffectsRenderer`'s
// expanding, fading blast): one entry per `CombatEffectKind` — an
// `<x>_impact` per projectile type, the heal glow and the mob death poof —
// so a new kind is a type error until it has a look.

import type { CombatEffectKind } from "@/stores/useCombatEffectsStore";

export interface ICombatEffectStyle {
  /** The blast shell's color (and its light's). */
  readonly color: string;
  /** The brighter core inside it. */
  readonly coreColor: string;
  /** The shell's radius once fully grown. */
  readonly radius: number;
  readonly durationMs: number;
  /** The flash's light at its brightest (it fades with the blast). */
  readonly lightIntensity: number;
}

/** Look of each effect kind: color, final blast radius, and duration. */
export const EFFECT_STYLES: Record<CombatEffectKind, ICombatEffectStyle> = {
  fireball_impact: {
    color: "#ff7a1a",
    coreColor: "#ffd23f",
    radius: 1.4,
    durationMs: 450,
    lightIntensity: 14,
  },
  waterball_impact: {
    color: "#1ac8ff",
    coreColor: "#c9f6ff",
    radius: 1.3,
    durationMs: 400,
    lightIntensity: 8,
  },
  // A gust scatters wide and fast, but there is little to light
  wind_gust_impact: {
    color: "#b8f5e6",
    coreColor: "#f2fffb",
    radius: 1.6,
    durationMs: 320,
    lightIntensity: 3,
  },
  // A boulder shatters into a tight, dusty burst with no glow of its own
  rock_blast_impact: {
    color: "#8c7351",
    coreColor: "#d9c9a2",
    radius: 1.2,
    durationMs: 500,
    lightIntensity: 2,
  },
  // A healing orb bursts into a soft, slow green bloom wherever it lands
  healing_orb_impact: {
    color: "#5ee878",
    coreColor: "#d8ffe0",
    radius: 1.3,
    durationMs: 480,
    lightIntensity: 6,
  },
  // An arrow striking home: a small, quick puff of dust and splinters
  arrow_impact: {
    color: "#b89a6a",
    coreColor: "#efe2c4",
    radius: 0.45,
    durationMs: 260,
    lightIntensity: 1,
  },
  // Zoltraak piercing home: a sharp, quick flash of violet-white light
  zoltraak_impact: {
    color: "#b9a4ff",
    coreColor: "#ffffff",
    radius: 1.1,
    durationMs: 340,
    lightIntensity: 10,
  },
  // Sorganeil closing on its quarry: a slower, wider violet bloom
  sorganeil_impact: {
    color: "#a46bff",
    coreColor: "#f3e6ff",
    radius: 1.35,
    durationMs: 540,
    lightIntensity: 8,
  },
  // One of Catastravia's arrows: a small, bright spark of white-gold
  light_arrow_impact: {
    color: "#ffe08a",
    coreColor: "#fffbe8",
    radius: 0.6,
    durationMs: 260,
    lightIntensity: 3,
  },
  // An ice shard shattering: a tight, cold burst of splinters
  ice_shard_impact: {
    color: "#8fdcff",
    coreColor: "#eafaff",
    radius: 1.0,
    durationMs: 380,
    lightIntensity: 4,
  },
  // Boon landing on an ally: a gentle golden bloom, slower than a blast
  boon_orb_impact: {
    color: "#ffd166",
    coreColor: "#fff6d0",
    radius: 1.1,
    durationMs: 560,
    lightIntensity: 6,
  },
  // Life Drain biting into its quarry: a dark crimson burst, quick and tight
  life_drain_impact: {
    color: "#c8264f",
    coreColor: "#ffc2d1",
    radius: 1.0,
    durationMs: 420,
    lightIntensity: 5,
  },
  // A falling star bursting on the ground: a wide, bright violet-white flash
  falling_star_impact: {
    color: "#c8b4ff",
    coreColor: "#fffbe8",
    radius: 1.3,
    durationMs: 380,
    lightIntensity: 9,
  },
  // Healing landing on someone: a gentle glow blooming from their body,
  // smaller and longer than a burst so it reads as mending, not an impact
  heal_glow: {
    color: "#8effa6",
    coreColor: "#ffffff",
    radius: 0.9,
    durationMs: 650,
    lightIntensity: 5,
  },
  mob_death: {
    color: "#b8f5c0",
    coreColor: "#ffffff",
    radius: 1.0,
    durationMs: 350,
    lightIntensity: 4,
  },
};

export function getCombatEffectStyle(kind: CombatEffectKind): ICombatEffectStyle {
  return EFFECT_STYLES[kind];
}

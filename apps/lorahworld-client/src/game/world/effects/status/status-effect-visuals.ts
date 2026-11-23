// status-effect-visuals.ts
//
// How each status effect shows on whoever carries it, as layers drawn
// round the body: a hexagonal bubble for a barrier, a glowing mote with a
// real light for lumen, motes of one shape moving one way (streaks at a
// hastened runner's feet, stones circling a stoneskinned one, embers rising
// off the empowered, embers circling a flame-warded one, blue motes round
// the clear-minded, feathers drifting down round the featherfallen, frost
// falling off a chilled mob, bubbles rising round a water breather), a
// glow on the body (the empowered's ember
// warmth, a flame ward's heat, the concealed's faint shimmer, a chilled
// mob's frost), ripples at a water walker's feet, rings of light
// binding a mob, flames licking up a burning one, and mud churning round
// the feet of a mired one. A `Record` over every
// effect, so a new effect is a type error until it has a look.

import { statusEffectIds, type StatusEffectId } from "@lorahworld/common/StatusEffects";

/** How a swarm of motes moves round the body. */
export type MoteMotion =
  /** Circling the body at different heights, bobbing. */
  | "orbit"
  /** Lifting off from round the feet to above the head, fading. */
  | "rise"
  /** Drifting down from above the head to the feet, swaying. */
  | "fall"
  /** Racing round the feet, low and fast. */
  | "swirl_feet";

/** What one mote is. */
export type MoteShape = "glow" | "stone" | "feather" | "streak" | "flake";

export type StatusVisualLayer =
  | { readonly kind: "barrier_shell"; readonly color: string; readonly accent_color: string }
  | {
      readonly kind: "light_mote";
      readonly color: string;
      readonly accent_color: string;
      readonly light_intensity: number;
      readonly light_distance: number;
    }
  | {
      readonly kind: "motes";
      readonly motion: MoteMotion;
      readonly shape: MoteShape;
      readonly count: number;
      readonly color: string;
      /** A mote's size (world units, before the body's scale). */
      readonly size: number;
      /** Loops per second (or turns, for circling motions). */
      readonly speed: number;
    }
  | {
      readonly kind: "body_glow";
      readonly color: string;
      readonly opacity: number;
      /** How fast it breathes; a faster one wavers like a heat haze. */
      readonly pulse_hz: number;
    }
  | { readonly kind: "foot_ripples"; readonly color: string; readonly count: number }
  | {
      readonly kind: "binding_rings";
      readonly color: string;
      readonly accent_color: string;
      readonly count: number;
    }
  | {
      readonly kind: "flames";
      readonly color: string;
      readonly accent_color: string;
      readonly count: number;
      readonly light_intensity: number;
    };

export type StatusVisualLayerKind = StatusVisualLayer["kind"];

/** Every status effect's look, layer by layer. */
export const STATUS_EFFECT_VISUALS: Record<StatusEffectId, readonly StatusVisualLayer[]> = {
  // Players
  haste: [
    { kind: "motes", motion: "swirl_feet", shape: "streak", count: 5, color: "#fff1a8", size: 0.05, speed: 1.6 },
  ],
  water_walking: [{ kind: "foot_ripples", color: "#5fe0ff", count: 3 }],
  featherfall: [
    { kind: "motes", motion: "fall", shape: "feather", count: 4, color: "#f4f1ea", size: 0.06, speed: 0.35 },
  ],
  barrier: [{ kind: "barrier_shell", color: "#a46bff", accent_color: "#e8dcff" }],
  stoneskin: [
    { kind: "motes", motion: "orbit", shape: "stone", count: 5, color: "#8d8a84", size: 0.07, speed: 0.4 },
  ],
  empowered: [
    { kind: "body_glow", color: "#ff7a2a", opacity: 0.16, pulse_hz: 1.4 },
    { kind: "motes", motion: "rise", shape: "glow", count: 6, color: "#ffb347", size: 0.035, speed: 0.8 },
  ],
  clarity: [
    { kind: "motes", motion: "orbit", shape: "glow", count: 4, color: "#7fc8ff", size: 0.04, speed: 0.55 },
  ],
  concealed: [
    { kind: "body_glow", color: "#6b5a8e", opacity: 0.12, pulse_hz: 3.2 },
    { kind: "motes", motion: "rise", shape: "glow", count: 3, color: "#9d8cc4", size: 0.025, speed: 0.4 },
  ],
  lumen: [
    { kind: "light_mote", color: "#ffe9a8", accent_color: "#fffdf2", light_intensity: 8, light_distance: 14 },
  ],
  // A potion of water breathing: small pale bubbles rising round the body
  water_breathing: [
    { kind: "motes", motion: "rise", shape: "glow", count: 5, color: "#c4f4ff", size: 0.028, speed: 0.55 },
  ],
  // Mobs
  bound: [{ kind: "binding_rings", color: "#a46bff", accent_color: "#f3e6ff", count: 3 }],
  chilled: [
    { kind: "body_glow", color: "#8fdcff", opacity: 0.16, pulse_hz: 0.8 },
    { kind: "motes", motion: "fall", shape: "flake", count: 5, color: "#eafaff", size: 0.035, speed: 0.6 },
  ],
  flame_ward: [
    { kind: "body_glow", color: "#ff5a1a", opacity: 0.1, pulse_hz: 2.4 },
    { kind: "motes", motion: "orbit", shape: "glow", count: 7, color: "#ff8c2a", size: 0.045, speed: 0.9 },
  ],
  burning: [{ kind: "flames", color: "#ff6a1a", accent_color: "#ffd23f", count: 4, light_intensity: 3 }],
  // Clods of mud churning slowly round the feet of a mired mob, the ground
  // rippling where it sinks
  mired: [
    { kind: "motes", motion: "swirl_feet", shape: "stone", count: 8, color: "#6b4a2a", size: 0.05, speed: 0.35 },
    { kind: "foot_ripples", color: "#8a6a3a", count: 2 },
  ],
};

/** One status effect's layers. */
export function getStatusEffectVisualLayers(effect_id: StatusEffectId): readonly StatusVisualLayer[] {
  return STATUS_EFFECT_VISUALS[effect_id];
}

/** A status effect list as either the players' wire entries or the mobs' bare ids. */
export type TStatusEffectList = readonly ({ readonly effect_id: StatusEffectId } | StatusEffectId)[] | undefined;

/** Read once per list (the stores keep a list's identity while it is unchanged). */
const KEY_CACHE = new WeakMap<object, string>();

/**
 * The effects worth drawing on whoever carries `list`, in registry order
 * with no repeats, as one string — what a renderer selects from the store,
 * so a list re-sent with new expiries (or a barrier soaking a hit) keeps
 * the same key and re-renders nothing.
 */
export function statusEffectVisualKey(list: TStatusEffectList): string {
  if (!list || list.length === 0) return "";
  const cached: string | undefined = KEY_CACHE.get(list);
  if (cached !== undefined) return cached;
  const present = new Set<StatusEffectId>(
    list.map((entry) => (typeof entry === "string" ? entry : entry.effect_id)),
  );
  const key: string = statusEffectIds
    .filter((effect_id) => present.has(effect_id) && STATUS_EFFECT_VISUALS[effect_id].length > 0)
    .join(",");
  KEY_CACHE.set(list, key);
  return key;
}

/** The effect ids a {@link statusEffectVisualKey} names. */
export function parseStatusEffectVisualKey(key: string): StatusEffectId[] {
  if (key.length === 0) return [];
  return key.split(",") as StatusEffectId[];
}

/**
 * How solid a barrier's bubble looks (0.3..1) with `magnitude` damage left
 * to soak of the most it has held (`peak`): fading as it is worn down, but
 * never quite out until it breaks.
 */
export function barrierShellStrength(magnitude: number | undefined, peak: number): number {
  if (magnitude === undefined || peak <= 0) return 1;
  const left: number = Math.min(1, Math.max(0, magnitude / peak));
  return 0.3 + 0.7 * left;
}

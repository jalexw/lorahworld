// spell-effect-visuals.ts
//
// How a spell that works without a projectile looks when it takes effect
// (a `spellEffectPlayed` event): which kind of visual plays — a sparkle on
// the caster for a buff, a ring sweeping out over an aura's reach, or one of
// the great strikes' own (lightning from the sky, an eruption of flame, a
// whirlpool, a tornado, a shockwave, a ring of frost, a fall of snow, a
// bolt leaping from foe to foe, a blink's flashes at either end, a breath
// or wave filling a cone, the ground cracking open, a zone smouldering for
// as long as it lasts, a rift in the sky that a barrage falls from, a
// gravity well, roots bursting up) — in which colors, for how long, how
// brightly it lights the world and what it sounds like. A spell named here gets its own look; any other falls back
// to its effect kind's visual in its school's colors, so a new spell is
// shown without a line of code.

import {
  getSpellDefinition,
  SKY_BARRAGE_SLANT,
  type SpellEffect,
  type SpellEffectKind,
  type SpellId,
} from "@lorahworld/common/Combat";
import type { SkillTreeId } from "@lorahworld/common/SkillTrees";
import type { SoundEffectId } from "@/game/audio/sound-effects";

/** Every kind of visual a spell effect can play (one component each). */
export const spellVisualKinds = [
  "sparkle",
  "aura_ring",
  "lightning",
  "flame_eruption",
  "whirlpool",
  "tornado",
  "shockwave",
  "frost_ring",
  "snowfall",
  "chain_bolt",
  "blink",
  "cone_blast",
  "ground_crack",
  "ground_zone",
  "sky_rift",
  "gravity_well",
  "root_burst",
] as const satisfies readonly string[];

export type SpellVisualKind = (typeof spellVisualKinds)[number];

/** A school's two colors: its main glow and the paler highlight inside it. */
export interface ISpellVisualPalette {
  readonly color: string;
  readonly accent_color: string;
}

export interface ISpellVisualStyle extends ISpellVisualPalette {
  readonly kind: SpellVisualKind;
  readonly duration_ms: number;
  /** The light it sheds at its brightest (0: none). */
  readonly light_intensity: number;
  /** Played when it takes effect within earshot (null: silent). */
  readonly sound: SoundEffectId | null;
  /** Whether everyone it reached also sparkles (a party aura's). */
  readonly marks_targets: boolean;
}

/** The magic schools' colors, matching their projectiles and icons. */
export const SCHOOL_PALETTES: Partial<Record<SkillTreeId, ISpellVisualPalette>> = {
  fire_magic: { color: "#ff6a1a", accent_color: "#ffd23f" },
  water_magic: { color: "#1ac8ff", accent_color: "#c9f6ff" },
  wind_magic: { color: "#9ff0dc", accent_color: "#f2fffb" },
  earth_magic: { color: "#9c7a4f", accent_color: "#e0cfa5" },
  life_magic: { color: "#5ee878", accent_color: "#e0ffe6" },
  arcane_magic: { color: "#a46bff", accent_color: "#f3e6ff" },
  frost_magic: { color: "#7fd6ff", accent_color: "#eefbff" },
  enchantment: { color: "#ffd166", accent_color: "#fff6d0" },
};

/** For a spell of some tree without a palette of its own. */
export const FALLBACK_SPELL_PALETTE: ISpellVisualPalette = {
  color: "#c8c8ff",
  accent_color: "#ffffff",
};

type TKindDefaults = Pick<ISpellVisualStyle, "duration_ms" | "light_intensity" | "sound">;

/** Each visual kind's own timing, light and sound. */
export const SPELL_VISUAL_KIND_DEFAULTS: Record<SpellVisualKind, TKindDefaults> = {
  sparkle: { duration_ms: 900, light_intensity: 3, sound: "buff_shimmer" },
  aura_ring: { duration_ms: 1300, light_intensity: 4, sound: "buff_shimmer" },
  lightning: { duration_ms: 800, light_intensity: 40, sound: "thunder_crack" },
  flame_eruption: { duration_ms: 1200, light_intensity: 16, sound: "flame_roar" },
  whirlpool: { duration_ms: 1500, light_intensity: 4, sound: "vortex_swirl" },
  tornado: { duration_ms: 1500, light_intensity: 0, sound: "vortex_swirl" },
  shockwave: { duration_ms: 1100, light_intensity: 0, sound: "ground_rumble" },
  frost_ring: { duration_ms: 1100, light_intensity: 5, sound: "frost_chime" },
  snowfall: { duration_ms: 1700, light_intensity: 2, sound: "frost_chime" },
  chain_bolt: { duration_ms: 700, light_intensity: 14, sound: "chain_zap" },
  blink: { duration_ms: 650, light_intensity: 6, sound: "blink_pop" },
  cone_blast: { duration_ms: 700, light_intensity: 10, sound: "flame_roar" },
  ground_crack: { duration_ms: 1100, light_intensity: 0, sound: "ground_rumble" },
  // A zone's own duration replaces this (see getSpellVisualStyle)
  ground_zone: { duration_ms: 6000, light_intensity: 6, sound: "buff_shimmer" },
  // A barrage's own fall replaces this (see getSpellVisualStyle)
  sky_rift: { duration_ms: 1800, light_intensity: 8, sound: "star_shower" },
  gravity_well: { duration_ms: 1200, light_intensity: 6, sound: "gravity_hum" },
  root_burst: { duration_ms: 1500, light_intensity: 0, sound: "roots_creak" },
};

/** The visual a spell plays when nothing names one for it, by what it does. */
export const SPELL_EFFECT_KIND_VISUALS: Record<SpellEffectKind, SpellVisualKind> = {
  projectile: "sparkle",
  self_heal: "sparkle",
  self_regen: "sparkle",
  self_buff: "sparkle",
  flower_field: "aura_ring",
  aura_buff: "aura_ring",
  aura_heal: "aura_ring",
  area_strike: "aura_ring",
  chain_strike: "chain_bolt",
  blink: "blink",
  grow_crops: "aura_ring",
  cone_strike: "cone_blast",
  zone: "ground_zone",
  sky_barrage: "sky_rift",
};

/** The effect kinds whose every target sparkles too. */
const TARGET_MARKING_EFFECT_KINDS: ReadonlySet<SpellEffectKind> = new Set(["aura_buff", "aura_heal"]);

type TSpellVisualOverride = Partial<Omit<ISpellVisualStyle, "marks_targets">> & {
  readonly kind: SpellVisualKind;
};

/** The great strikes, each with a look of its own. */
export const SPELL_VISUAL_OVERRIDES: Partial<Record<SpellId, TSpellVisualOverride>> = {
  // Lightning crashing down out of the sky, white-violet
  judradjim: { kind: "lightning", color: "#cdb8ff", accent_color: "#ffffff" },
  // Flames erupting out of the ground
  hellfire: { kind: "flame_eruption" },
  // The water drawn down into a whirlpool
  maelstrom: { kind: "whirlpool" },
  // Waldgose: a tornado spun up on the spot
  waldgose: { kind: "tornado" },
  // The ground heaving out from the caster
  earthquake: { kind: "shockwave" },
  // A ring of ice spikes bursting out from the caster
  frost_nova: { kind: "frost_ring" },
  // Snow and ice falling out of a sudden cloud
  blizzard: { kind: "snowfall" },
  // A gust bursting out from the caster, quick and loud
  repulse: { kind: "aura_ring", duration_ms: 700, sound: "vortex_swirl" },
  // A roaring cone of flame
  dragons_breath: { kind: "cone_blast", color: "#ff5a10", accent_color: "#ffe08a" },
  // A wall of water surging out
  tidal_wave: { kind: "cone_blast", duration_ms: 800, light_intensity: 3, sound: "wave_crash" },
  // The earth splitting in a line
  fissure: { kind: "ground_crack" },
  // Zones: the ground ablaze, turned to sand, or blossoming with light
  wildfire: { kind: "ground_zone", color: "#ff5a10", accent_color: "#ffd23f", light_intensity: 12, sound: "flame_roar" },
  quicksand: { kind: "ground_zone", color: "#c9a35f", accent_color: "#f0dca8", light_intensity: 0, sound: "ground_rumble" },
  sacred_grove: { kind: "ground_zone", color: "#7ef09a", accent_color: "#ffe1ee", light_intensity: 7, sound: "buff_shimmer" },
  // Rifts in the sky: a violet star-rift, a dark hail cloud
  starfall: { kind: "sky_rift", color: "#a46bff", accent_color: "#fffbe8" },
  hailstorm: { kind: "sky_rift", color: "#9fb4c8", accent_color: "#eefbff", light_intensity: 3 },
  gravity_well: { kind: "gravity_well", color: "#6a3dc2", accent_color: "#e0ccff" },
  entangling_roots: { kind: "root_burst" },
  // The wind streaking along: a blink in the wind's colours, with a rush of air
  storm_step: { kind: "blink", sound: "vortex_swirl" },
  // A hymn ringing out over the party
  battle_hymn: { kind: "aura_ring", duration_ms: 1500, sound: "hymn_chord" },
};

/** A school's palette, or the fallback. */
export function getSchoolPalette(skill_tree_id: SkillTreeId): ISpellVisualPalette {
  return SCHOOL_PALETTES[skill_tree_id] ?? FALLBACK_SPELL_PALETTE;
}

/** How long a zone lingers on the ground, or a barrage takes to fall, in ms — null for anything else. */
export function getSpellEffectSpanMs(effect: SpellEffect): number | null {
  switch (effect.kind) {
    case "zone":
      return effect.duration_seconds * 1000;
    case "sky_barrage":
      // The highest drop's fall along the slanting shower, and a moment to settle
      return (
        ((effect.height + effect.stagger_height) / Math.cos(SKY_BARRAGE_SLANT) / effect.speed + 0.6) * 1000
      );
    default:
      return null;
  }
}

/** Everything about how `spell_id` looks when it takes effect. */
export function getSpellVisualStyle(spell_id: SpellId): ISpellVisualStyle {
  const spell = getSpellDefinition(spell_id);
  const override: TSpellVisualOverride | undefined = SPELL_VISUAL_OVERRIDES[spell_id];
  const kind: SpellVisualKind = override?.kind ?? SPELL_EFFECT_KIND_VISUALS[spell.effect.kind];
  const span: number | null = getSpellEffectSpanMs(spell.effect);
  return {
    ...getSchoolPalette(spell.skill_tree_id),
    ...SPELL_VISUAL_KIND_DEFAULTS[kind],
    ...override,
    ...(span !== null ? { duration_ms: span } : {}),
    kind,
    marks_targets: TARGET_MARKING_EFFECT_KINDS.has(spell.effect.kind),
  };
}

/**
 * How `spell_id` looks played as a visual of `kind` — its own look when
 * that is its kind, otherwise its colors with that kind's timing and light
 * (an aura's sparkle on someone it reached).
 */
export function getSpellVisualStyleAs(spell_id: SpellId, kind: SpellVisualKind): ISpellVisualStyle {
  const style: ISpellVisualStyle = getSpellVisualStyle(spell_id);
  if (style.kind === kind) return style;
  return { ...style, ...SPELL_VISUAL_KIND_DEFAULTS[kind], kind };
}

import type { ItemTypeId } from "@lorahworld/common/Inventory";
import type { IWearablePattern, IWornItem } from "@lorahworld/common/Equipment";
import { getWornFabric, type IFabric } from "./fabric/fabric";

/**
 * How a trouser leg hangs below the knee: `straight` (the cloth pants: a
 * plain tube from the knee with a little flare at the cuff), `fitted`
 * (hugging the calf and narrowing to the ankle) or `flared` (narrow at the
 * knee, widening into a bell at the cuff).
 */
export type TrouserFit = "straight" | "fitted" | "flared";

/**
 * Where a hem falls, measured down the leg: 0–1 along the thigh (hip to
 * knee), 1–2 along the shin (knee to ankle). Full-length trousers are 2.
 * Being in leg units, a hem sits at the same place on every rig style.
 */
export type LegHem = number;

export interface TrousersStyle {
  readonly kind: "trousers";
  readonly fit: TrouserFit;
  /** Where the trouser legs end; below it the leg is bare. */
  readonly hem: LegHem;
  /**
   * Plate over the legs (greaves): the legs drawn as polished metal, with
   * a domed cop over each knee.
   */
  readonly plated?: boolean;
}

/** Ripples pressed round a skirt, deepening from nothing at the waist to `depth` at the hem. */
export interface SkirtRipples {
  /** `pleats` fold sharply (a triangle wave), `folds` drape softly (a sine). */
  readonly shape: "pleats" | "folds";
  /** How many round the skirt. */
  readonly count: number;
  /** How far in and out they reach at the hem, in rig units. */
  readonly depth: number;
}

/**
 * A skirt sewn in gathered tiers, one below the other, each flaring out
 * over the top of the next like a ruffle — a tutu's layers of tulle, a
 * ruffle skirt, a ball gown's flounces.
 */
export interface SkirtTiers {
  /** How many tiers, sharing the skirt's length between them. */
  readonly count: number;
  /** How much more each tier widens per unit it falls, on top of the skirt's own flare. */
  readonly ruffle: number;
}

export interface SkirtStyle {
  readonly kind: "skirt";
  readonly hem: LegHem;
  /** How far the skirt widens per unit it falls below the hips — an A-line. */
  readonly flare: number;
  /** Pressed round the whole skirt, or — on a tiered one — round every tier, deepening to its hem. */
  readonly ripples?: SkirtRipples;
  /** A band a shade darker round the hem, this tall (rig units). */
  readonly hemTrim?: number;
  readonly tiers?: SkirtTiers;
}

/**
 * How a piece worn on the legs is drawn. Trousers are paint plus shape —
 * the hips and the legs take the colour down to the hem, the shins hang in
 * the cut's fit — and a skirt is a shell hung from the waistband over bare
 * legs, swung by them as they move (see `CharacterModel/Skirt.tsx`).
 */
export type LegwearStyle = TrousersStyle | SkirtStyle;

/** The cloth pants: full-length, straight-legged trousers. */
export const DEFAULT_LEGWEAR_STYLE: TrousersStyle = {
  kind: "trousers",
  fit: "straight",
  hem: 2,
};

/**
 * The client-side half of the legs slot's wearables: how each one is cut.
 * A legs wearable without an entry here is drawn as plain trousers, and the
 * registry test fails, so a new pair of trousers or a new skirt is an item
 * entry plus a line here.
 */
export const LEGWEAR_STYLES: Partial<Record<ItemTypeId, LegwearStyle>> &
  Record<
    | "cloth_pants"
    | "cloth_shorts"
    | "leather_trousers"
    | "flared_trousers"
    | "pleated_skirt"
    | "cloth_skirt"
    | "long_skirt"
    | "iron_greaves"
    | "tutu"
    | "ruffle_skirt"
    | "polka_dot_skirt"
    | "gingham_skirt"
    | "heart_skirt",
    LegwearStyle
  > = {
  cloth_pants: DEFAULT_LEGWEAR_STYLE,
  cloth_shorts: { kind: "trousers", fit: "straight", hem: 0.62 },
  leather_trousers: { kind: "trousers", fit: "fitted", hem: 2 },
  flared_trousers: { kind: "trousers", fit: "flared", hem: 2 },
  pleated_skirt: {
    kind: "skirt",
    hem: 0.55,
    flare: 0.42,
    ripples: { shape: "pleats", count: 16, depth: 0.02 },
  },
  cloth_skirt: {
    kind: "skirt",
    hem: 1.08,
    flare: 0.3,
    ripples: { shape: "folds", count: 7, depth: 0.012 },
  },
  iron_greaves: { kind: "trousers", fit: "fitted", hem: 2, plated: true },
  long_skirt: {
    kind: "skirt",
    hem: 1.72,
    flare: 0.22,
    ripples: { shape: "folds", count: 9, depth: 0.026 },
    hemTrim: 0.05,
  },
  // Short layers of tulle standing out from the hips
  tutu: {
    kind: "skirt",
    hem: 0.4,
    flare: 1.25,
    ripples: { shape: "folds", count: 22, depth: 0.012 },
    tiers: { count: 3, ruffle: 0.85 },
  },
  ruffle_skirt: {
    kind: "skirt",
    hem: 0.92,
    flare: 0.3,
    ripples: { shape: "folds", count: 12, depth: 0.012 },
    tiers: { count: 3, ruffle: 0.28 },
  },
  // A circle skirt: full, with deep, swishy folds
  polka_dot_skirt: {
    kind: "skirt",
    hem: 0.8,
    flare: 0.62,
    ripples: { shape: "folds", count: 8, depth: 0.028 },
  },
  gingham_skirt: {
    kind: "skirt",
    hem: 0.5,
    flare: 0.46,
    ripples: { shape: "pleats", count: 20, depth: 0.018 },
  },
  heart_skirt: {
    kind: "skirt",
    hem: 1.18,
    flare: 0.32,
    ripples: { shape: "folds", count: 8, depth: 0.016 },
  },
};

export function getLegwearStyle(item_type_id: ItemTypeId): LegwearStyle {
  return LEGWEAR_STYLES[item_type_id] ?? DEFAULT_LEGWEAR_STYLE;
}

/** How far below the hip joints a hem falls on legs with these segment lengths. */
export function getHemDepthBelowHips(
  hem: LegHem,
  thighLength: number,
  shinLength: number,
): number {
  const clamped: number = Math.max(0, Math.min(2, hem));
  return clamped <= 1
    ? clamped * thighLength
    : thighLength + (clamped - 1) * shinLength;
}

/** Trousers as the legs draw them: their colour, cut and hem (trousers are never printed). */
export interface IWornTrousers {
  readonly color: string;
  readonly fit: TrouserFit;
  readonly hem: LegHem;
  readonly plated: boolean;
}

/** A skirt as the torso hangs it: its colour, print and cut. */
export interface IWornSkirt {
  readonly color: string;
  readonly pattern: IWearablePattern | null;
  readonly style: SkirtStyle;
}

export interface IWornLegwear {
  readonly trousers: IWornTrousers | null;
  readonly skirt: IWornSkirt | null;
}

/** What the rig draws for the worn legs piece (both null when the legs are bare). */
export function resolveWornLegwear(worn: IWornItem | null | undefined): IWornLegwear {
  if (!worn) {
    return { trousers: null, skirt: null };
  }
  const { color, pattern }: IFabric = getWornFabric(worn);
  const style: LegwearStyle = getLegwearStyle(worn.item_type_id);
  return style.kind === "skirt"
    ? { trousers: null, skirt: { color, pattern, style } }
    : { trousers: { color, fit: style.fit, hem: style.hem, plated: style.plated ?? false }, skirt: null };
}

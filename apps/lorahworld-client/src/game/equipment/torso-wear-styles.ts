import type { ItemTypeId } from "@lorahworld/common/Inventory";
import type { IWearablePattern, IWornItem } from "@lorahworld/common/Equipment";
import type { SkirtStyle } from "./legwear-styles";
import { getWornFabric, type IFabric } from "./fabric/fabric";

/**
 * How a piece worn on the torso is drawn. Every one paints the shirt — the
 * body from the belt to the neck and the shoulders — in its colour; beyond
 * that:
 *
 * - `sleeves`: `none` leaves the arms bare (the shoulders' straps are the
 *   bodice's own), `short` ones end in a cuff above the elbow, `puff` ones
 *   are round, gathered balloons over the shoulder tied off above the
 *   elbow, `long` ones run to a cuff at the wrist.
 * - `hem`: the piece falls past the belt — a tunic to the thigh, a robe
 *   nearly to the ground —, hung from the waistband and swung by the legs
 *   like a skirt (`CharacterModel/Skirt.tsx`), in the piece's colour.
 * - `plate`: a cuirass of hammered metal over the chest and back, with
 *   rounded pauldrons over the shoulders when `pauldrons` (drawn in the
 *   piece's colour, metallic, over whatever shirt colour shows at the arms).
 * - `neckline`: the bodice is cut lower than the neck — the skin of the
 *   chest shows above it — at the front by `depth`, half that at the back,
 *   and not at all over the shoulders, where the bodice becomes its straps.
 * - `sash`: a broad ribbon round the waist, over the skirt's top, tied in a
 *   bow at the back.
 * - `dress`: the bodice and skirt are one piece, so the belt of whatever is
 *   worn on the legs under it does not show at the waist.
 */
export type SleeveStyle = "none" | "short" | "puff" | "long";

/**
 * The shape of a neckline round the front: `scoop` a soft curve, `square` a
 * flat front with steep sides, `sweetheart` the two curves over the bust
 * meeting in a dip at the middle.
 */
export type NecklineShape = "scoop" | "square" | "sweetheart";

export interface Neckline {
  readonly shape: NecklineShape;
  /** How far below the neck the bodice is cut at the middle of the front (rig units). */
  readonly depth: number;
}

export interface SashStyle {
  /** The ribbon's colour; a lighter shade of the dress when omitted. */
  readonly color?: string;
}

export interface TorsoWearStyle {
  readonly sleeves: SleeveStyle;
  readonly hem?: SkirtStyle;
  readonly plate?: { readonly pauldrons: boolean };
  readonly neckline?: Neckline;
  readonly sash?: SashStyle;
  readonly dress?: boolean;
}

/** The cloth shirt: short sleeves, the hem tucked under the belt. */
export const DEFAULT_TORSO_WEAR_STYLE: TorsoWearStyle = { sleeves: "short" };

/**
 * The client-side half of the torso slot's wearables. A torso wearable
 * without an entry is drawn as a plain shirt, and the registry test fails,
 * so a new top is an item entry plus a line here.
 */
export const TORSO_WEAR_STYLES: Partial<Record<ItemTypeId, TorsoWearStyle>> &
  Record<
    | "cloth_shirt"
    | "leather_tunic"
    | "cloth_tunic"
    | "wizard_robe"
    | "iron_cuirass"
    | "sundress"
    | "strawberry_sundress"
    | "gingham_dress"
    | "floral_tea_dress"
    | "party_dress"
    | "ball_gown"
    | "starlight_gown"
    | "puff_sleeve_blouse"
    | "candy_stripe_top",
    TorsoWearStyle
  > = {
  cloth_shirt: DEFAULT_TORSO_WEAR_STYLE,
  leather_tunic: {
    sleeves: "short",
    hem: { kind: "skirt", hem: 0.28, flare: 0.22, ripples: { shape: "folds", count: 6, depth: 0.008 } },
  },
  cloth_tunic: {
    sleeves: "long",
    hem: { kind: "skirt", hem: 0.5, flare: 0.28, ripples: { shape: "folds", count: 7, depth: 0.01 } },
  },
  wizard_robe: {
    sleeves: "long",
    hem: {
      kind: "skirt",
      hem: 1.86,
      flare: 0.24,
      ripples: { shape: "folds", count: 9, depth: 0.024 },
      hemTrim: 0.06,
    },
  },
  iron_cuirass: { sleeves: "short", plate: { pauldrons: true } },
  sundress: {
    dress: true,
    sleeves: "none",
    neckline: { shape: "scoop", depth: 0.14 },
    hem: { kind: "skirt", hem: 0.95, flare: 0.36, ripples: { shape: "folds", count: 8, depth: 0.018 } },
  },
  strawberry_sundress: {
    dress: true,
    sleeves: "none",
    neckline: { shape: "square", depth: 0.12 },
    hem: { kind: "skirt", hem: 0.86, flare: 0.42, ripples: { shape: "folds", count: 8, depth: 0.018 } },
    sash: { color: "#e11d48" },
  },
  gingham_dress: {
    dress: true,
    sleeves: "puff",
    neckline: { shape: "square", depth: 0.11 },
    hem: { kind: "skirt", hem: 1.02, flare: 0.38, ripples: { shape: "folds", count: 9, depth: 0.018 } },
    sash: { color: "#ffffff" },
  },
  floral_tea_dress: {
    dress: true,
    sleeves: "puff",
    neckline: { shape: "sweetheart", depth: 0.15 },
    hem: { kind: "skirt", hem: 1.42, flare: 0.3, ripples: { shape: "folds", count: 9, depth: 0.02 } },
  },
  party_dress: {
    dress: true,
    sleeves: "puff",
    neckline: { shape: "scoop", depth: 0.1 },
    hem: {
      kind: "skirt",
      hem: 0.62,
      flare: 0.5,
      ripples: { shape: "folds", count: 14, depth: 0.011 },
      tiers: { count: 3, ruffle: 0.32 },
    },
    sash: { color: "#ffffff" },
  },
  ball_gown: {
    dress: true,
    sleeves: "puff",
    neckline: { shape: "sweetheart", depth: 0.17 },
    hem: {
      kind: "skirt",
      hem: 1.95,
      flare: 0.58,
      ripples: { shape: "folds", count: 12, depth: 0.026 },
      tiers: { count: 3, ruffle: 0.1 },
    },
    sash: {},
  },
  starlight_gown: {
    dress: true,
    sleeves: "long",
    neckline: { shape: "scoop", depth: 0.12 },
    hem: { kind: "skirt", hem: 1.9, flare: 0.36, ripples: { shape: "folds", count: 10, depth: 0.026 } },
  },
  puff_sleeve_blouse: { sleeves: "puff" },
  candy_stripe_top: { sleeves: "short" },
};

export function getTorsoWearStyle(item_type_id: ItemTypeId): TorsoWearStyle {
  return TORSO_WEAR_STYLES[item_type_id] ?? DEFAULT_TORSO_WEAR_STYLE;
}

/** The worn torso piece as the rig draws it: its colour, print and cut. */
export interface IWornTorso {
  readonly color: string;
  readonly pattern: IWearablePattern | null;
  readonly style: TorsoWearStyle;
}

/** What the rig draws for the worn torso piece (null when the torso is bare). */
export function resolveWornTorso(worn: IWornItem | null | undefined): IWornTorso | null {
  if (!worn) {
    return null;
  }
  const { color, pattern }: IFabric = getWornFabric(worn);
  return { color, pattern, style: getTorsoWearStyle(worn.item_type_id) };
}

/** How much darker plate's rims and rivets are than the plate. */
export const PLATE_TRIM_SHADE: number = 0.62;
/** How plate armour shines: metallic, a soft polish. */
export const PLATE_METALNESS: number = 0.55;
export const PLATE_ROUGHNESS: number = 0.38;

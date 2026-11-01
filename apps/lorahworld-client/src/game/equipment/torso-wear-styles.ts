import type { ItemTypeId } from "@lorahworld/common/Inventory";
import { getWornItemColor, type IWornItem } from "@lorahworld/common/Equipment";
import type { SkirtStyle } from "./legwear-styles";

/**
 * How a piece worn on the torso is drawn. Every one paints the shirt — the
 * body from the belt to the neck and the shoulders — in its colour; beyond
 * that:
 *
 * - `sleeves`: `short` ones end in a cuff above the elbow, `long` ones run
 *   to a cuff at the wrist.
 * - `hem`: the piece falls past the belt — a tunic to the thigh, a robe
 *   nearly to the ground —, hung from the waistband and swung by the legs
 *   like a skirt (`CharacterModel/Skirt.tsx`), in the piece's colour.
 * - `plate`: a cuirass of hammered metal over the chest and back, with
 *   rounded pauldrons over the shoulders when `pauldrons` (drawn in the
 *   piece's colour, metallic, over whatever shirt colour shows at the arms).
 */
export interface TorsoWearStyle {
  readonly sleeves: "short" | "long";
  readonly hem?: SkirtStyle;
  readonly plate?: { readonly pauldrons: boolean };
}

/** The cloth shirt: short sleeves, the hem tucked under the belt. */
export const DEFAULT_TORSO_WEAR_STYLE: TorsoWearStyle = { sleeves: "short" };

/**
 * The client-side half of the torso slot's wearables. A torso wearable
 * without an entry is drawn as a plain shirt, and the registry test fails,
 * so a new top is an item entry plus a line here.
 */
export const TORSO_WEAR_STYLES: Partial<Record<ItemTypeId, TorsoWearStyle>> &
  Record<"cloth_shirt" | "leather_tunic" | "cloth_tunic" | "wizard_robe" | "iron_cuirass", TorsoWearStyle> = {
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
};

export function getTorsoWearStyle(item_type_id: ItemTypeId): TorsoWearStyle {
  return TORSO_WEAR_STYLES[item_type_id] ?? DEFAULT_TORSO_WEAR_STYLE;
}

/** The worn torso piece as the rig draws it: its colour and cut. */
export interface IWornTorso {
  readonly color: string;
  readonly style: TorsoWearStyle;
}

/** What the rig draws for the worn torso piece (null when the torso is bare). */
export function resolveWornTorso(worn: IWornItem | null | undefined): IWornTorso | null {
  if (!worn) {
    return null;
  }
  return { color: getWornItemColor(worn), style: getTorsoWearStyle(worn.item_type_id) };
}

/** How much darker plate's rims and rivets are than the plate. */
export const PLATE_TRIM_SHADE: number = 0.62;
/** How plate armour shines: metallic, a soft polish. */
export const PLATE_METALNESS: number = 0.55;
export const PLATE_ROUGHNESS: number = 0.38;

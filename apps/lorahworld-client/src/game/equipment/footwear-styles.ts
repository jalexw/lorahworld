import type { ItemTypeId } from "@lorahworld/common/Inventory";
import { getWornItemColor, type IWornItem } from "@lorahworld/common/Equipment";

/**
 * How a piece worn on the feet is drawn: always the round bean of a shoe
 * (`CharacterModel/Shoe.tsx`), and for a boot a shaft up the shin over
 * whatever the leg wears (`CharacterModel/BootShaft.tsx`), `shaft` of the
 * way from the ankle to the knee, with a cuff round its top. `metal` draws
 * it all as polished iron.
 */
export interface FootwearStyle {
  /** How far up the shin the shaft reaches (0 = a shoe, 1 = to the knee). */
  readonly shaft: number;
  readonly metal?: boolean;
}

/** The cloth shoes: no shaft. */
export const DEFAULT_FOOTWEAR_STYLE: FootwearStyle = { shaft: 0 };

/**
 * The client-side half of the feet slot's wearables: a feet wearable
 * without an entry is drawn as plain shoes, and the registry test fails.
 */
export const FOOTWEAR_STYLES: Partial<Record<ItemTypeId, FootwearStyle>> &
  Record<"cloth_shoes" | "leather_boots" | "iron_boots", FootwearStyle> = {
  cloth_shoes: DEFAULT_FOOTWEAR_STYLE,
  leather_boots: { shaft: 0.52 },
  iron_boots: { shaft: 0.44, metal: true },
};

export function getFootwearStyle(item_type_id: ItemTypeId): FootwearStyle {
  return FOOTWEAR_STYLES[item_type_id] ?? DEFAULT_FOOTWEAR_STYLE;
}

/** The worn feet piece as the legs draw it. */
export interface IWornFootwear {
  readonly color: string;
  readonly style: FootwearStyle;
}

/** What the legs draw for the worn feet piece (null for bare feet). */
export function resolveWornFootwear(worn: IWornItem | null | undefined): IWornFootwear | null {
  if (!worn) {
    return null;
  }
  return { color: getWornItemColor(worn), style: getFootwearStyle(worn.item_type_id) };
}

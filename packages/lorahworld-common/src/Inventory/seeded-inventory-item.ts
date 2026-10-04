// seeded-inventory-item.ts
//
// Item stacks minted from a seeded random stream instead of the system's —
// for items the world generator puts into the world (the loot in an
// abandoned castle's chests), which must come out identical every time a
// chunk is generated. The stack's id is a well-formed version 4 UUID drawn
// from the stream; it is born at time 0.

import type { IInventoryItem } from "./IInventoryItem";
import type { ItemTypeId } from "./ItemTypeId";

/** A random source in [0, 1) (a seeded stream). */
export type TItemSeedRandom = () => number;

/** A version 4 UUID whose random bits come from `random`. */
export function seededUuid(random: TItemSeedRandom): string {
  const bytes: number[] = Array.from({ length: 16 }, () => Math.floor(random() * 256) & 0xff);
  bytes[6] = (bytes[6]! & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8]! & 0x3f) | 0x80; // RFC 4122 variant
  const hex: string = bytes.map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** A stack of `quantity` items whose id comes from the seeded stream. */
export function createSeededInventoryItem(
  item_type_id: ItemTypeId,
  quantity: number,
  random: TItemSeedRandom,
): IInventoryItem {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new TypeError("Expected an item stack quantity of at least one!");
  }
  return {
    type: "item",
    item_id: seededUuid(random),
    created_at: 0,
    item_type_id,
    quantity,
  };
}

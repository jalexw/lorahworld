/**
 * Every kind of item that can exist in an inventory: the humble tree stick
 * (a melee weapon) and the fire staff (casts fireballs).
 */
export const itemTypeIds = [
  "tree_stick",
  "fire_staff",
] as const satisfies readonly string[];

export type ItemTypeId = (typeof itemTypeIds)[number];

export function isItemTypeId(value: unknown): value is ItemTypeId {
  return (
    typeof value === "string" && (itemTypeIds as readonly string[]).includes(value)
  );
}

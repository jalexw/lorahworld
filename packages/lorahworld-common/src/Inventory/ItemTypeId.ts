/**
 * Every kind of item that can exist in an inventory. For now the only item in
 * the game is the humble tree stick.
 */
export const itemTypeIds = ["tree_stick"] as const satisfies readonly string[];

export type ItemTypeId = (typeof itemTypeIds)[number];

export function isItemTypeId(value: unknown): value is ItemTypeId {
  return (
    typeof value === "string" && (itemTypeIds as readonly string[]).includes(value)
  );
}

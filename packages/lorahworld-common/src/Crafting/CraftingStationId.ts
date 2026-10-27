/**
 * The places things are crafted at, besides the crafter's own hands: a
 * recipe names the station it needs (or none), and crafting it needs a
 * block of that station within reach (`crafting-reach.ts`). The order is
 * the crafting dialog's and the wiki's.
 */
export const craftingStationIds = [
  "workbench",
  "campfire",
  "alchemy_table",
] as const satisfies readonly string[];

export type CraftingStationId = (typeof craftingStationIds)[number];

export function isCraftingStationId(value: unknown): value is CraftingStationId {
  return (
    typeof value === "string" && (craftingStationIds as readonly string[]).includes(value)
  );
}

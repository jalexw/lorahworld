// crafting-stations.ts
//
// The station registry: which blocks each station is. The workbench and
// the alchemy table are blocks of their own (`Blocks/crafting-station-
// block-types.ts`); the campfire is the camps' campfire block, so the
// goblins' fires are stations too.

import type { BlockType } from "@/Blocks/BlockType";
import type { ICraftingStationDefinition } from "./CraftingStationDefinition";
import { craftingStationIds, type CraftingStationId } from "./CraftingStationId";

export const CRAFTING_STATIONS: Record<CraftingStationId, ICraftingStationDefinition> = {
  workbench: {
    station_id: "workbench",
    display_name: "Workbench",
    description:
      "Tools, arrows, chests, dressed stone, furniture — a bookshelf, a rug, a lantern — and the alchemy table are made at a workbench.",
    block_types: ["WORKBENCH"],
  },
  campfire: {
    station_id: "campfire",
    display_name: "Campfire",
    description:
      "Bread, pies and stew are cooked over a campfire's flames, flower pots fired and sand blown into glass flasks — a camp's will do.",
    block_types: ["CAMPFIRE"],
    opens_on: "cooking",
  },
  alchemy_table: {
    station_id: "alchemy_table",
    display_name: "Alchemy Table",
    description: "Potions are brewed at an alchemy table, each in a glass flask.",
    block_types: ["ALCHEMY_TABLE"],
  },
};

export function getCraftingStationDefinition(
  station_id: CraftingStationId,
): ICraftingStationDefinition {
  const definition = CRAFTING_STATIONS[station_id];
  if (!definition) {
    throw new Error(`Unknown crafting station: '${String(station_id)}'`);
  }
  return definition;
}

export function listCraftingStationDefinitions(): readonly ICraftingStationDefinition[] {
  return craftingStationIds.map((station_id) => getCraftingStationDefinition(station_id));
}

/** The station a block is, or null for a block that is none. */
export function findCraftingStationForBlockType(
  block_type: BlockType,
): CraftingStationId | null {
  return (
    listCraftingStationDefinitions().find((station) => station.block_types.includes(block_type))
      ?.station_id ?? null
  );
}

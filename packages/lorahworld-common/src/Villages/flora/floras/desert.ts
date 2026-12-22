// desert.ts — the dunes: cacti and dead bushes on the open sand, and a watered acacia
// for shade on the square and in the odd yard.

import type { IVillageFlora } from "../VillageFlora";

export const DESERT_FLORA: IVillageFlora = {
  flora_id: "desert",
  display_name: "Desert",
  planting: {
    flowers: ["SUNFLOWER", "POPPY"],
    crops: ["WHEAT", "PUMPKIN"],
    hedges: 0,
    street_trees: [
      { kind: "acacia", variant: "acacia", height: [5, 5], weight: 1 },
    ],
    square_trees: [
      { kind: "acacia", variant: "acacia", height: [5, 6], weight: 1 },
    ],
    trees: [
      { kind: "cactus", variant: "cactus", height: [2, 3], weight: 3 },
      { kind: "cactus", variant: "saguaro", height: [3, 5], weight: 2 },
    ],
    yard_trees: [{ log: "ACACIA_LOG", leaves: "ACACIA_LEAVES", crown: "flat" }],
  },
  builds: {
    orchard: 0, lily_pond: 0, village_green: 0, lumber_yard: 0, cottage_garden: 0.2, apiary: 0.3,
    vegetable_garden: 0.5, animal_pen: 1.5, wayside_shrine: 1.5,
  },
  grounds: {
    growth: { tree: 0.6, copse: 0.4, bushes: 0.5, flowers: 0, rocks: 1.5 },
    gardens: 0.4,
    undergrowth: ["DEAD_BUSH"],
    bushes: ["DEAD_BUSH"],
    tufts: ["DEAD_BUSH"],
    rocks: ["STONES"],
    boulder: "sandstone",
    bed_soil: "DIRT",
    climber: null,
  },
};

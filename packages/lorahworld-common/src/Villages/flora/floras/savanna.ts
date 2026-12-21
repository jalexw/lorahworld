// savanna.ts — the sun-scorched grassland: flat-topped acacias far apart, sunflowers and
// dry scrub.

import type { IVillageFlora } from "../VillageFlora";

export const SAVANNA_FLORA: IVillageFlora = {
  flora_id: "savanna",
  display_name: "Savanna",
  planting: {
    flowers: ["SUNFLOWER", "POPPY", "DANDELION"],
    crops: ["WHEAT", "SUNFLOWER", "PUMPKIN"],
    hedges: 0,
    street_trees: [
      { kind: "acacia", variant: "acacia", height: [5, 5], weight: 1 },
    ],
    square_trees: [
      { kind: "acacia", variant: "acacia", height: [5, 6], weight: 1 },
    ],
    trees: [
      { kind: "acacia", variant: "acacia", height: [4, 5], weight: 1 },
    ],
    yard_trees: [{ log: "ACACIA_LOG", leaves: "ACACIA_LEAVES", crown: "flat" }],
  },
  builds: {
    orchard: 0.3, lily_pond: 0.3, village_green: 0.3, cottage_garden: 0.4, lumber_yard: 0.5,
    animal_pen: 1.5,
  },
  grounds: {
    growth: { tree: 0.6, copse: 0.5, bushes: 0.8, flowers: 0.8 },
    gardens: 0.8,
    undergrowth: ["TALL_GRASS", "DEAD_BUSH"],
    bushes: ["BUSH", "DEAD_BUSH", "BERRY_BUSH"],
    tufts: ["TALL_GRASS", "TALL_GRASS", "TALL_GRASS"],
    rocks: ["STONES", "STONES", "TALL_GRASS"],
    boulder: "sandstone",
    bed_soil: "DIRT",
    climber: null,
  },
};

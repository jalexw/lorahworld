// boreal.ts — the snowy pine woods: dark conifers, the odd birch, ferns and berries.

import type { IVillageFlora } from "../VillageFlora";

export const BOREAL_FLORA: IVillageFlora = {
  flora_id: "boreal",
  display_name: "Taiga",
  planting: {
    flowers: ["BLUEBELL", "EDELWEISS"],
    crops: ["BERRY_BUSH", "MUSHROOM"],
    hedges: 0,
    street_trees: [
      { kind: "birch", variant: "birch", height: [7, 7], weight: 1 },
      { kind: "pine", variant: "pine", height: [7, 7], weight: 2 },
    ],
    square_trees: [
      { kind: "pine", variant: "pine", height: [7, 8], weight: 1 },
    ],
    trees: [
      { kind: "pine", variant: "pine", height: [5, 6], weight: 4 },
      { kind: "pine", variant: "spruce", height: [8, 10], weight: 3 },
      { kind: "birch", variant: "birch", height: [5, 6], weight: 1 },
    ],
    yard_trees: [{ log: "PINE_LOG", leaves: "PINE_LEAVES", crown: "spire" }],
  },
  builds: {
    orchard: 0.3, cottage_garden: 0.5, lily_pond: 0.5, lumber_yard: 2.5,
  },
  grounds: {
    growth: { bushes: 0.6, flowers: 0.5 },
    gardens: 0.6,
    undergrowth: ["FERN", "MUSHROOM"],
    bushes: ["BUSH", "BERRY_BUSH"],
    tufts: ["FERN", "FERN"],
    rocks: ["STONES"],
    boulder: "snowy",
    bed_soil: "DIRT",
    climber: null,
  },
};

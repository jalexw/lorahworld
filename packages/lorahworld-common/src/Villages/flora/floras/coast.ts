// coast.ts — the sandy shores: a few birches and pines out of the wind, daisies and
// tufts of dune grass.

import type { IVillageFlora } from "../VillageFlora";

export const COAST_FLORA: IVillageFlora = {
  flora_id: "coast",
  display_name: "Coast",
  planting: {
    flowers: ["DAISY", "LAVENDER"],
    crops: ["WHEAT", "BERRY_BUSH"],
    hedges: 0,
    street_trees: [
      { kind: "birch", variant: "birch", height: [7, 7], weight: 1 },
    ],
    square_trees: [
      { kind: "birch", variant: "birch", height: [7, 8], weight: 1 },
    ],
    trees: [
      { kind: "pine", variant: "pine", height: [5, 6], weight: 2 },
      { kind: "birch", variant: "birch", height: [5, 6], weight: 1 },
    ],
    yard_trees: [{ log: "BIRCH_LOG", leaves: "BIRCH_LEAVES" }],
  },
  grounds: {
    growth: { tree: 0.5, copse: 0.4, bushes: 0.5, flowers: 0.6, rocks: 1.5 },
    gardens: 0.6,
    undergrowth: ["TALL_GRASS"],
    bushes: ["BUSH", "DEAD_BUSH"],
    tufts: ["TALL_GRASS", "TALL_GRASS", "TALL_GRASS"],
    rocks: ["STONES"],
    boulder: "sandstone",
    bed_soil: "DIRT",
    climber: null,
  },
};

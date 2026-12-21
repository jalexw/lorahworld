// blossom.ts — the cherry groves: blossom over the square, the streets and every yard.

import type { IVillageFlora } from "../VillageFlora";

export const BLOSSOM_FLORA: IVillageFlora = {
  flora_id: "blossom",
  display_name: "Cherry groves",
  planting: {
    flowers: ["TULIP", "DAISY", "LAVENDER", "LILY"],
    crops: ["WHEAT", "BERRY_BUSH", "PUMPKIN"],
    hedges: 1,
    street_trees: [
      { kind: "cherry", variant: "cherry", height: [5, 5], weight: 1 },
    ],
    square_trees: [
      { kind: "cherry", variant: "great_cherry", height: [7, 7], weight: 2 },
      { kind: "cherry", variant: "cherry", height: [5, 6], weight: 1 },
    ],
    trees: [
      { kind: "cherry", variant: "cherry", height: [3, 4], weight: 3 },
      { kind: "cherry", variant: "great_cherry", height: [5, 6], weight: 1 },
    ],
    yard_trees: [{ log: "CHERRY_LOG", leaves: "CHERRY_LEAVES" }],
  },
  grounds: {
    growth: {},
    gardens: 1,
    undergrowth: ["TALL_GRASS", "BUSH"],
    bushes: ["BUSH", "BUSH", "BERRY_BUSH"],
    tufts: ["TALL_GRASS", "TALL_GRASS"],
    rocks: ["STONES", "STONES", "TALL_GRASS"],
    boulder: "mossy",
    bed_soil: "GRASS_BLOCK",
    climber: "ROSE_TRELLIS",
  },
};

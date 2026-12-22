// alpine.ts — the bare rock of the mountains and the stony shores: wind-bitten pines
// in what soil there is, and boulders.

import type { IVillageFlora } from "../VillageFlora";

export const ALPINE_FLORA: IVillageFlora = {
  flora_id: "alpine",
  display_name: "Bare heights",
  planting: {
    flowers: ["EDELWEISS"],
    crops: ["BERRY_BUSH", "WHEAT"],
    hedges: 0,
    street_trees: [
      { kind: "pine", variant: "pine", height: [7, 7], weight: 1 },
    ],
    square_trees: [
      { kind: "pine", variant: "pine", height: [7, 8], weight: 1 },
    ],
    trees: [
      { kind: "pine", variant: "pine", height: [5, 6], weight: 1 },
    ],
    yard_trees: [{ log: "PINE_LOG", leaves: "PINE_LEAVES", crown: "spire" }],
  },
  builds: {
    orchard: 0.2, lily_pond: 0.3, village_green: 0.3, cottage_garden: 0.4, apiary: 0.5,
    animal_pen: 1.5,
  },
  grounds: {
    growth: { tree: 0.5, copse: 0.4, bushes: 0.5, flowers: 0.35, rocks: 2.5, boulder: 2 },
    gardens: 0.5,
    undergrowth: ["BUSH", "STONES"],
    bushes: ["BUSH", "DEAD_BUSH"],
    tufts: ["STONES"],
    rocks: ["STONES"],
    boulder: "stone",
    bed_soil: "DIRT",
    climber: null,
  },
};

// frozen.ts — the open snow, where hardly anything grows: a few planted pines, dead
// bushes and stones, edelweiss in the beds.

import type { IVillageFlora } from "../VillageFlora";

export const FROZEN_FLORA: IVillageFlora = {
  flora_id: "frozen",
  display_name: "Snowfields",
  planting: {
    flowers: ["EDELWEISS"],
    crops: ["BERRY_BUSH"],
    hedges: 0,
    street_trees: [
      { kind: "pine", variant: "pine", height: [7, 7], weight: 1 },
    ],
    square_trees: [
      { kind: "pine", variant: "pine", height: [7, 8], weight: 1 },
    ],
    trees: [
      { kind: "pine", variant: "pine", height: [5, 6], weight: 3 },
      { kind: "dead", variant: "dead", height: [3, 4], weight: 1 },
    ],
    yard_trees: [{ log: "PINE_LOG", leaves: "PINE_LEAVES", crown: "spire" }],
  },
  builds: {
    orchard: 0, lily_pond: 0, village_green: 0, cottage_garden: 0.2, apiary: 0.2,
    vegetable_garden: 0.4, lumber_yard: 0.5, animal_pen: 1.5, hay_yard: 1.5, storehouse: 1.5,
  },
  grounds: {
    growth: { tree: 0.35, copse: 0.2, bushes: 0.4, flowers: 0.25, rocks: 2, boulder: 1.5 },
    gardens: 0.4,
    undergrowth: ["DEAD_BUSH", "STONES"],
    bushes: ["DEAD_BUSH"],
    tufts: ["DEAD_BUSH"],
    rocks: ["STONES"],
    boulder: "snowy",
    bed_soil: "DIRT",
    climber: null,
  },
};

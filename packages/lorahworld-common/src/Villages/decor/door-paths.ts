// door-paths.ts
//
// The dirt footpath from every building's and farm plot's door to the
// street, square or trail it is reached from (`IVillageLot.path`).

import type { IVillageDecorPass } from "./VillageDecor";

export const DOOR_PATHS_PASS: IVillageDecorPass = {
  pass_id: "door_paths",
  run({ plan, surface }) {
    for (const lot of [...plan.buildings, ...plan.plots]) {
      for (const [x, z] of lot.path) {
        surface(x, z, "DIRT");
      }
    }
  },
};

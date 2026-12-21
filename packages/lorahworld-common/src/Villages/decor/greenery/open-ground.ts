// open-ground.ts
//
// The ground nobody built on, between and behind the lots and out to the
// village's edge: a tree here, a copse there, bushes, flowers and stones
// (`ground-features.ts`), and what the farms keep by their fences — thicker
// towards the edge, and most of it left open grass. The ground is walked in
// a loose grid, one roll a square of it, so nothing clumps by chance.

import { pickWeighted } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { TVillageZone } from "../../VillageSpec";
import { villageZones } from "../../VillageSpec";
import type { IVillageFlora } from "../../flora";
import { villageZoneAt } from "../../village-zones";
import type { IVillageDecorPass } from "../VillageDecor";
import { villageLotGround } from "../village-lot-ground";
import { stackFarmStores } from "./farm-stores";
import { VILLAGE_GROUND_FEATURES, type IVillageGroundFeature } from "./ground-features";

export const OPEN_GROUND_PASS_ID = "open_ground" as const satisfies string;

/** How many cells across each square of the grid is. */
const GROUND_PITCH = 5 as const satisfies number;
/** How many places in a square are tried for open ground. */
const GROUND_TRIES = 3 as const satisfies number;

type TWeightedFeatures = Record<TVillageZone, { lay: IVillageGroundFeature["lay"]; weight: number }[]>;

/** How often each feature turns up in each zone, where this flora grows. */
function weightedFeatures({ grounds: { growth } }: IVillageFlora): TWeightedFeatures {
  const scale = (id: IVillageGroundFeature["feature_id"]): number => (id === "grass" ? 1 : (growth[id] ?? 1));
  return Object.fromEntries(
    villageZones.map((zone) => [
      zone,
      VILLAGE_GROUND_FEATURES.map(({ feature_id, lay, weight }) => ({ lay, weight: weight[zone] * scale(feature_id) })),
    ]),
  ) as TWeightedFeatures;
}

export const OPEN_GROUND_PASS: IVillageDecorPass = {
  pass_id: OPEN_GROUND_PASS_ID,
  run(context) {
    const { spec, plan, random, usageAt, isNearVillager } = context;
    if (!spec.streetscape) {
      return;
    }
    stackFarmStores(context);
    const lots = villageLotGround(plan);
    const features = weightedFeatures(plan.flora);
    const { min_x, min_z, max_x, max_z } = plan.bounds;
    for (let from_z = min_z; from_z <= max_z; from_z += GROUND_PITCH) {
      for (let from_x = min_x; from_x <= max_x; from_x += GROUND_PITCH) {
        for (let attempt = 0; attempt < GROUND_TRIES; attempt++) {
          const x = from_x + Math.floor(random() * GROUND_PITCH);
          const z = from_z + Math.floor(random() * GROUND_PITCH);
          if (x <= max_x && z <= max_z && usageAt(x, z) === "unbuilt" && !lots.isLot(x, z) && !isNearVillager(x, z)) {
            const { zone } = villageZoneAt(spec.zones, plan.extent, x, z);
            pickWeighted(features[zone], random()).lay(context, x, z);
            break;
          }
        }
      }
    }
  },
};

import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { VILLAGE_FOUNTAIN_MODEL } from "./village-fountain-model";

/** A round pool with a water fountain on a pedestal in the middle (see `village-fountain-model.ts`). */
export const VILLAGE_FOUNTAIN_PREFAB = createVoxelPrefab({
  prefab_id: "village_fountain",
  display_name: "Village Fountain",
  description:
    "The heart of a village square: a round pool of clear water inside a rim of stone seats, and on a pedestal in the middle a water fountain playing its jet into the air. Lanterns and flower pots stand on the rim's corners, roses and tulips at the plaza's. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(VILLAGE_FOUNTAIN_MODEL),
  foundation: "COBBLESTONE",
});

export default VILLAGE_FOUNTAIN_PREFAB;

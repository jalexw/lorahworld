import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { WATER_WELL_MODEL } from "./water-well-model";

/** A round stone well with water in its shaft, under a little roof (see `water-well-model.ts`). */
export const WATER_WELL_PREFAB = createVoxelPrefab({
  prefab_id: "water_well",
  display_name: "Water Well",
  description:
    "A round cobblestone well with still water in its shaft, a windlass log across it between two oak posts, and a little slate roof over the top — the heart of a village green. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(WATER_WELL_MODEL),
  foundation: "COBBLESTONE",
});

export default WATER_WELL_PREFAB;

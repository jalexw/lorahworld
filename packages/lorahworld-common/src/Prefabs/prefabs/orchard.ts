import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { ORCHARD_MODEL } from "./orchard-model";

/** A fenced orchard of small fruit trees (see `orchard-model.ts`). */
export const ORCHARD_PREFAB = createVoxelPrefab({
  prefab_id: "orchard",
  display_name: "Orchard",
  description:
    "Apple trees and blossoming cherries planted in staggered rows inside an oak fence, berry bushes between them, a picking basket under the tree by the gate and a barrel waiting for the fruit. Its fence stands on dirt wherever the ground falls away.",
  voxels: parseVoxelModel(ORCHARD_MODEL),
  foundation: "DIRT",
});

export default ORCHARD_PREFAB;

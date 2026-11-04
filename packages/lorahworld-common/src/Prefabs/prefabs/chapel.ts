import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { CHAPEL_MODEL } from "./chapel-model";

/** A little stone chapel with a belfry (see `chapel-model.ts`). */
export const CHAPEL_PREFAB = createVoxelPrefab({
  prefab_id: "chapel",
  display_name: "Chapel",
  description:
    "A little stone chapel under a steep stone roof, its tall windows glazed down both sides: a runner up the aisle between rows of oak pews to an altar with a lantern on it, bookshelves and flower pots either side, and over the door an open belfry on the ridge, a lantern glowing in it for a bell, under a stone spire. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(CHAPEL_MODEL),
  foundation: "COBBLESTONE",
});

export default CHAPEL_PREFAB;

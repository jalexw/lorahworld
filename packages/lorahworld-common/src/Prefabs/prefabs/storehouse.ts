import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { STOREHOUSE_MODEL } from "./storehouse-model";

/** The town's storehouse: a tall pine granary with a loft and a hoist over its doors (see `storehouse-model.ts`). */
export const STOREHOUSE_PREFAB = createVoxelPrefab({
  prefab_id: "storehouse",
  display_name: "Storehouse",
  description:
    "A tall, plain granary of pine boards on cobblestone footings, its great doorway open two blocks wide up a ramp, and over the loft's loading door a hoist beam with a bale of hay hanging from it. Inside, barrels stacked three high, hay and chests, and a flight of oak stairs up to a loft full of more. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(STOREHOUSE_MODEL),
  foundation: "COBBLESTONE",
});

export default STOREHOUSE_PREFAB;

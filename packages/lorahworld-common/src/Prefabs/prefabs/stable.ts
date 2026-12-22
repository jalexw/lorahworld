import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { STABLE_MODEL } from "./stable-model";

/** The town's stable: a long, low thatched shed of stalls, open at the front (see `stable-model.ts`). */
export const STABLE_PREFAB = createVoxelPrefab({
  prefab_id: "stable",
  display_name: "Stable",
  description:
    "A long, low stable under thatch, boarded in pine at the back and open all along its front between oak posts: three stalls parted by fences and strewn with straw, hay in two and a trough of water in the third, and a tack bay with barrels, a workbench and a chest, lanterns either side of the way in. Propped on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(STABLE_MODEL),
  foundation: "COBBLESTONE",
});

export default STABLE_PREFAB;

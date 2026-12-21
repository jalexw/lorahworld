import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { LUMBER_YARD_MODEL } from "./lumber-yard-model";

/** A woodcutter's yard of stacked logs (see `lumber-yard-model.ts`). */
export const LUMBER_YARD_PREFAB = createVoxelPrefab({
  prefab_id: "lumber_yard",
  display_name: "Lumber Yard",
  description:
    "A woodcutter's yard: oak, birch and pine logs stacked in long piles, sawn boards kept dry under a thatched lean-to beside a rack of tools, a chopping stump, a workbench and a barrel, and a campfire to warm your hands at. It stands on dirt wherever the ground falls away.",
  voxels: parseVoxelModel(LUMBER_YARD_MODEL),
  foundation: "DIRT",
});

export default LUMBER_YARD_PREFAB;

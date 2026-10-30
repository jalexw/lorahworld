import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { COTTAGE_MODEL } from "./cottage-model";

/** A timber-framed cottage with a hearth, a chest and a workbench inside (see `cottage-model.ts`). */
export const COTTAGE_PREFAB = createVoxelPrefab({
  prefab_id: "cottage",
  display_name: "Cottage",
  description:
    "A timber-framed house of oak planks under a slate roof: a door up a stone step, windows on every side, and inside a hearth with its chimney, a chest, a workbench and a rug. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(COTTAGE_MODEL),
  foundation: "COBBLESTONE",
});

export default COTTAGE_PREFAB;

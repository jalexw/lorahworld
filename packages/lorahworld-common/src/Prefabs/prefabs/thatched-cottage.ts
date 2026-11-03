import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { THATCHED_COTTAGE_MODEL } from "./thatched-cottage-model";

/** A whitewashed, timber-framed cottage under a golden thatch (see `thatched-cottage-model.ts`). */
export const THATCHED_COTTAGE_PREFAB = createVoxelPrefab({
  prefab_id: "thatched_cottage",
  display_name: "Thatched Cottage",
  description:
    "A long, low cottage of whitewashed plaster and timber framing under a deep golden thatch: a door up a stone step between lanterns and roses, glazed windows front, back and side, and inside a hearth with its brick chimney, an oak table with four chairs, bookshelves, barrels, a workbench and a chest. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(THATCHED_COTTAGE_MODEL),
  foundation: "COBBLESTONE",
});

export default THATCHED_COTTAGE_PREFAB;

import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { HAY_YARD_MODEL } from "./hay-yard-model";

/** A farmyard corner of haystacks and a loaded hand cart (see `hay-yard-model.ts`). */
export const HAY_YARD_PREFAB = createVoxelPrefab({
  prefab_id: "hay_yard",
  display_name: "Hay Yard",
  description:
    "A corner of a farmyard fenced in oak: hay bales stacked up in steps, a hand cart loaded with more, a plank trough of still water and barrels by the opening. Its fence stands on dirt wherever the ground falls away.",
  voxels: parseVoxelModel(HAY_YARD_MODEL),
  foundation: "DIRT",
});

export default HAY_YARD_PREFAB;

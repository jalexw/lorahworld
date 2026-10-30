import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { WATCHTOWER_MODEL } from "./watchtower-model";

/** A stone tower with a stair winding up inside to a railed, roofed lookout (see `watchtower-model.ts`). */
export const WATCHTOWER_PREFAB = createVoxelPrefab({
  prefab_id: "watchtower",
  display_name: "Watchtower",
  description:
    "A square cobblestone tower pierced with arrow slits. A stair winds up round a pillar inside to a lookout of oak boards railed with fences under a pyramid roof, nine blocks above the ground — the first to see who comes. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(WATCHTOWER_MODEL),
  foundation: "COBBLESTONE",
});

export default WATCHTOWER_PREFAB;

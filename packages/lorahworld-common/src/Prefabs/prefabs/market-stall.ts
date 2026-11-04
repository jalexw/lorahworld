import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { MARKET_STALL_MODEL } from "./market-stall-model";

/** A market stall under a striped awning (see `market-stall-model.ts`). */
export const MARKET_STALL_PREFAB = createVoxelPrefab({
  prefab_id: "market_stall",
  display_name: "Market Stall",
  description:
    "A stall for market day on four log posts under a striped awning of cherry and birch planks: a counter of barrels across the front showing off pumpkins, a flower pot and a lantern, barrels and a chest behind, and room at the sides for the stallholder to step in. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(MARKET_STALL_MODEL),
  foundation: "COBBLESTONE",
});

export default MARKET_STALL_PREFAB;

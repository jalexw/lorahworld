import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { WAYSIDE_SHRINE_MODEL } from "./wayside-shrine-model";

/** A small roadside shrine (see `wayside-shrine-model.ts`). */
export const WAYSIDE_SHRINE_PREFAB = createVoxelPrefab({
  prefab_id: "wayside_shrine",
  display_name: "Wayside Shrine",
  description:
    "A little stone shrine for a crossroads: a step up to a carved pillar, candles burning in its niche under a tiny gabled roof, a lantern and a pot of flowers beside it and roses at its foot. It stands on a cobblestone foundation wherever the ground falls away.",
  voxels: parseVoxelModel(WAYSIDE_SHRINE_MODEL),
  foundation: "COBBLESTONE",
});

export default WAYSIDE_SHRINE_PREFAB;

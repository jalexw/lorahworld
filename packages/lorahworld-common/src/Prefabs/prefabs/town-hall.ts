import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { TOWN_HALL_MODEL } from "./town-hall-model";

/** The town's town hall: two storeys of stone and brick under a clock tower (see `town-hall-model.ts`). */
export const TOWN_HALL_PREFAB = createVoxelPrefab({
  prefab_id: "town_hall",
  display_name: "Town Hall",
  description:
    "The town's great landmark: two storeys of stone and clay brick under a slate roof, a chimney at either end, and over its pillared portico a clock tower with an open belfry and a stone spire. Inside a hall hung with banners, a long table with a dozen chairs, a hearth and suits of armour; up a wide flight of oak stairs the council's room, with its bookshelves, its desk and its chest, opens onto a balcony over the door. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(TOWN_HALL_MODEL),
  foundation: "COBBLESTONE",
});

export default TOWN_HALL_PREFAB;

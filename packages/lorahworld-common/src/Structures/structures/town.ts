import type { IVillageStructureDefinition } from "../StructureType";

/**
 * The town every world's spawn stands in: a great square with a fountain
 * and market stalls, roads out to all four sides lined with houses, the
 * tavern, the chapel, the watchtower, a barn and a windmill and their
 * fields — and every kind of villager, with every kind of quest. New
 * players appear on the square, south of the fountain (`keep_clear`), so
 * the first faces they see are the elder's and the watch captain's.
 */
export const TOWN: IVillageStructureDefinition = {
  structure_id: "town",
  layout: "village",
  display_name: "Town",
  description:
    "The town at the heart of every world, where new players first appear: a great gravel square round a fountain, market stalls along its edges, and roads out to all four sides lined with cottages and townhouses, a tavern, a chapel, a watchtower, a barn and a windmill among their fields and gardens. Every kind of villager lives here — the elder, the hunter, the farmer, the innkeeper and the watch captain — each with quests to give. No rift ever opens inside it.",
  village: {
    square_half_size: 11,
    centrepiece: "village_fountain",
    centrepiece_offset: [0, -7],
    market_stalls: [3, 4],
    roads: [4, 4],
    road_half_width: 1,
    max_extent: 36,
    landmarks: ["tavern", "chapel", "watchtower", "log_cabin", "barn", "windmill"],
    buildings: [
      { prefab_id: "cottage", weight: 4 },
      { prefab_id: "thatched_cottage", weight: 4 },
      { prefab_id: "brick_house", weight: 3 },
      { prefab_id: "stone_house", weight: 3 },
      { prefab_id: "log_cabin", weight: 2 },
      { prefab_id: "wheat_field", weight: 3 },
      { prefab_id: "animal_pen", weight: 2 },
      { prefab_id: "apiary", weight: 2 },
      { prefab_id: "cottage_garden", weight: 3 },
      { prefab_id: "gazebo", weight: 1 },
    ],
    max_buildings: 30,
    residents: [
      { npc_type_id: "village_elder", chance: 1, homes: [] },
      { npc_type_id: "watch_captain", chance: 1, homes: ["watchtower"] },
      { npc_type_id: "village_innkeeper", chance: 1, homes: ["tavern"] },
      { npc_type_id: "village_hunter", chance: 1, homes: ["log_cabin"] },
      { npc_type_id: "village_farmer", chance: 1, homes: ["barn", "windmill", "wheat_field"] },
    ],
    lamp_spacing: 7,
    // Where players appear (see `generateRandomSpawnLocation`), with room for a body round it
    keep_clear: { min_x: -5, min_z: -1, max_x: 5, max_z: 9 },
  },
  // Built at spawn alone, never rolled (see the biome generators' `planSpawnTown`)
  spawn_exclusion_chunk_radius: 0,
  garrison: [],
  trigger_radius: 0,
  garrison_spawn_radius: 0,
  respawn_seconds: 0,
};

export default TOWN;

import type { IVillageStructureDefinition } from "../StructureType";

/**
 * The town every world's spawn stands in: a great square with a fountain
 * and market stalls, broad roads out to all four sides, lanes filling the
 * quarters between them, and houses packed close in the middle — the
 * tavern, the chapel and the watchtower among them — thinning out to the
 * barns, the windmill and the farm plots at its edge. Every kind of
 * villager lives here, with every kind of quest. New players appear on the
 * square, south of the fountain (`keep_clear`), so the first faces they see
 * are the elder's and the watch captain's.
 */
export const TOWN: IVillageStructureDefinition = {
  structure_id: "town",
  layout: "village",
  display_name: "Town",
  description:
    "The town at the heart of every world, where new players first appear: a great gravel square round a fountain, market stalls along its edges, broad roads out to all four sides, and lanes between them lined with cottages and townhouses, a tavern, a chapel and a watchtower, out to the barns, the windmill, the fields and the gardens at its edge. Every kind of villager lives here — the elder, the hunter, the farmer, the innkeeper and the watch captain — each with quests to give. No rift ever opens inside it.",
  village: {
    square_half_size: 13,
    centrepiece: "village_fountain",
    centrepiece_offset: [0, -7],
    market_stalls: [4, 6],
    roads: [4, 4],
    road_half_width: 2,
    road_reach: [0.75, 0.88],
    trail_length: [5, 9],
    lanes: { count: [5, 8], width: 3, length: [16, 40], spacing: 12 },
    max_extent: 54,
    zones: [
      { zone: "core", reach: 0.5, lot_gap: [1, 1], setback: [0, 0] },
      { zone: "inner", reach: 0.85, lot_gap: [1, 2], setback: [0, 2] },
      { zone: "outer", reach: 1, lot_gap: [2, 5], setback: [1, 4] },
    ],
    landmarks: [
      { prefab_id: "tavern", zones: ["core"] },
      { prefab_id: "chapel", zones: ["core"] },
      { prefab_id: "watchtower" },
      { prefab_id: "log_cabin", zones: ["inner"] },
      { prefab_id: "barn", zones: ["outer"] },
      { prefab_id: "windmill", zones: ["outer"] },
    ],
    buildings: [
      { prefab_id: "brick_house", weight: 5, zones: ["core", "inner"] },
      { prefab_id: "stone_house", weight: 5, zones: ["core", "inner"] },
      { prefab_id: "cottage", weight: 4 },
      { prefab_id: "thatched_cottage", weight: 4 },
      { prefab_id: "log_cabin", weight: 3, zones: ["inner", "outer"] },
      { prefab_id: "tavern", weight: 0.5, zones: ["core", "inner"], most: 2 },
      { prefab_id: "gazebo", weight: 0.5, zones: ["core", "inner"], most: 2 },
      { prefab_id: "cottage_garden", weight: 1, zones: ["inner", "outer"], most: 4 },
      { prefab_id: "barn", weight: 1.5, zones: ["outer"], most: 3 },
    ],
    building_count: [48, 60],
    max_back_path: 26,
    outskirts: {
      count: [4, 8],
      plots: [
        { prefab_id: "wheat_field", weight: 4, zones: ["outer"] },
        { prefab_id: "animal_pen", weight: 3, zones: ["outer"] },
        { prefab_id: "apiary", weight: 2, zones: ["outer"], most: 2 },
        { prefab_id: "cottage_garden", weight: 2, zones: ["inner", "outer"] },
      ],
      max_path: 20,
    },
    styles: ["thatch_and_plaster", "stone_and_brick", "timber_and_log"],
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

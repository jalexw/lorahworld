import type { IVillageStructureDefinition } from "../StructureType";

/**
 * The town every world's spawn stands in: a great square with a fountain
 * and market stalls, broad roads out to all four sides, lanes filling the
 * quarters between them, and townhouses packed close in the middle — the
 * town hall, the tavern, the chapel, the bakery and the watchtower among
 * them — thinning out past the smithy to the stable, the barns, the
 * windmill and the farm plots at its edge. Every kind of
 * villager lives here, with every kind of quest. New players appear on the
 * square, south of the fountain (`keep_clear`), so the first faces they see
 * are the elder's and the watch captain's.
 */
export const TOWN: IVillageStructureDefinition = {
  structure_id: "town",
  layout: "village",
  display_name: "Town",
  description:
    "The town at the heart of every world, where new players first appear: a great cobbled square round a fountain, market stalls along its edges, broad roads out to all four sides, and lanes between them lined with townhouses and cottages, the town hall with its clock tower, a tavern, a chapel, a bakery and a watchtower, out past the smithy to the stable, the barns, the windmill, the fields, the orchards and the gardens at its edge. Every kind of villager lives here — the elder, the hunter, the farmer, the innkeeper and the watch captain — each with quests to give. No rift ever opens inside it.",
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
    // The largest first, while there is room for them — on its plaza alone (see `IVillageSite.max_extent`) most of all
    landmarks: [
      { prefab_id: "town_hall", zones: ["core"] },
      { prefab_id: "tavern", zones: ["core"] },
      { prefab_id: "chapel", zones: ["core"] },
      { prefab_id: "barn", zones: ["outer"] },
      { prefab_id: "blacksmith", zones: ["inner"] },
      { prefab_id: "windmill", zones: ["outer"] },
      { prefab_id: "watchtower" },
      { prefab_id: "log_cabin", zones: ["inner"] },
    ],
    buildings: [
      { prefab_id: "townhouse", weight: 9, zones: ["core", "inner"] },
      { prefab_id: "brick_house", weight: 4, zones: ["core", "inner"] },
      { prefab_id: "stone_house", weight: 4, zones: ["core", "inner"] },
      { prefab_id: "cottage", weight: 4 },
      { prefab_id: "thatched_cottage", weight: 4 },
      // Small enough for any gap: without a limit the back lots fill with them, whatever the town's style
      { prefab_id: "log_cabin", weight: 2, zones: ["outer"], most: 3 },
      { prefab_id: "tavern", weight: 0.5, zones: ["core", "inner"], most: 2 },
      { prefab_id: "bakery", weight: 2.5, zones: ["core", "inner"], most: 2 },
      { prefab_id: "storehouse", weight: 1.5, zones: ["inner", "outer"], most: 3 },
      { prefab_id: "gazebo", weight: 0.5, zones: ["core", "inner"], most: 1 },
      { prefab_id: "village_green", weight: 0.8, zones: ["core", "inner"], most: 1 },
      { prefab_id: "lily_pond", weight: 0.6, zones: ["inner"], most: 1 },
      { prefab_id: "cottage_garden", weight: 1, zones: ["inner", "outer"], most: 3 },
      { prefab_id: "vegetable_garden", weight: 1, zones: ["inner", "outer"], most: 3 },
      { prefab_id: "stable", weight: 2.5, zones: ["outer"], most: 2 },
      { prefab_id: "barn", weight: 1.5, zones: ["outer"], most: 3 },
    ],
    building_count: [48, 60],
    max_back_path: 26,
    outskirts: {
      count: [6, 10],
      plots: [
        { prefab_id: "wheat_field", weight: 4, zones: ["outer"], most: 3 },
        { prefab_id: "animal_pen", weight: 3, zones: ["outer"], most: 2 },
        { prefab_id: "orchard", weight: 3, zones: ["outer"], most: 2 },
        { prefab_id: "hay_yard", weight: 2, zones: ["outer"], most: 2 },
        { prefab_id: "apiary", weight: 2, zones: ["outer"], most: 1 },
        { prefab_id: "lumber_yard", weight: 1.5, zones: ["outer"], most: 1 },
        { prefab_id: "vegetable_garden", weight: 2, zones: ["inner", "outer"], most: 2 },
        { prefab_id: "cottage_garden", weight: 1.5, zones: ["inner", "outer"], most: 2 },
        { prefab_id: "graveyard", weight: 2, zones: ["inner", "outer"], most: 1 },
        { prefab_id: "lily_pond", weight: 1, zones: ["inner", "outer"], most: 1 },
        { prefab_id: "wayside_shrine", weight: 1.5, zones: ["outer"], most: 2 },
      ],
      max_path: 20,
    },
    styles: ["thatch_and_plaster", "stone_and_brick"],
    residents: [
      { npc_type_id: "village_elder", chance: 1, homes: [] },
      { npc_type_id: "watch_captain", chance: 1, homes: ["watchtower"] },
      { npc_type_id: "village_innkeeper", chance: 1, homes: ["tavern"] },
      { npc_type_id: "village_hunter", chance: 1, homes: ["log_cabin"] },
      { npc_type_id: "village_farmer", chance: 1, homes: ["barn", "windmill", "stable", "wheat_field", "orchard", "hay_yard"] },
    ],
    lamp_spacing: 7,
    streetscape: {
      square: { base: "COBBLESTONE", patch: "GRAVEL", patch_below: 0.36 },
      // Cobbles in the middle, gravel past them, and dirt where the town runs out into the fields
      roads: [
        { reach: 0.52, base: "COBBLESTONE", patch: "GRAVEL", patch_below: 0.36 },
        { reach: 0.74, base: "GRAVEL", patch: "DIRT", patch_below: 0.38 },
        { reach: 1, base: "DIRT", patch: "GRAVEL", patch_below: 0.38 },
      ],
      lanes: [
        { reach: 0.6, base: "GRAVEL", patch: "DIRT", patch_below: 0.4 },
        { reach: 1, base: "DIRT", patch: "GRAVEL", patch_below: 0.4 },
      ],
      paths: [
        { reach: 0.5, base: "GRAVEL", patch: "DIRT", patch_below: 0.35 },
        { reach: 1, base: "DIRT", patch_below: 0 },
      ],
      benches: 4,
      square_pieces: 6,
      square_trees: [2, 3],
      gate: { height: 4, post: "STONE_BRICKS", cap: "CHISELED_STONE_BRICKS", banner: "HERALDIC_BANNER", boundary: [4, 8] },
      lane_arches: 2,
      street_tree_spacing: 7,
    },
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

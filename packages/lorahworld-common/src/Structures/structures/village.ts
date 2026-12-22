import type { IVillageStructureDefinition } from "../StructureType";
import { VILLAGE_SPAWN_EXCLUSION_CHUNKS } from "../structure-constants";

/**
 * A village out in the wilds: a well on a gravel square, dirt roads leading
 * out and turning into trails, a lane or two branching off them, and the
 * houses of the people who live there — close about the square, with a
 * bakery or a smithy among them, looser further out, barns, a stable and a
 * windmill at the edge — in one style throughout, with their fields,
 * orchards, pens and gardens on the outskirts. Its elder keeps the
 * well, and as often as not its hunter, farmer, innkeeper or watch captain
 * stands before their own door, each with quests for a passing hero. Lamp
 * posts light its streets at night, and no rift ever tears open inside it.
 */
export const VILLAGE: IVillageStructureDefinition = {
  structure_id: "village",
  layout: "village",
  display_name: "Village",
  description:
    "A village out in the wilds: a well on a gravel square, dirt roads and lanes lined with the houses of the people who live there — mostly thatch and plaster in one village, stone and brick or log cabins in the next — a bakery or a smithy among them, and their barns, fields, orchards, pens and gardens on its outskirts, its streets lit by lamp posts at night. Its elder keeps the square, and its hunter, farmer, innkeeper or watch captain may stand before their own door — each with work for a passing hero. The old stones keep the rifts away: none ever opens inside a village.",
  village: {
    square_half_size: 8,
    centrepiece: "water_well",
    centrepiece_offset: [0, 0],
    market_stalls: [0, 2],
    roads: [2, 4],
    road_half_width: 1,
    road_reach: [0.65, 0.88],
    trail_length: [4, 8],
    lanes: { count: [1, 3], width: 2, length: [10, 20], spacing: 10 },
    // Near the most that keeps two villages STRUCTURE_MIN_CHUNK_DISTANCE chunks apart off each
    // other's ground (the biome generators' `villageSiteSpan`): the wider, the less freely it sits in its chunk
    max_extent: 32,
    zones: [
      { zone: "core", reach: 0.45, lot_gap: [1, 1], setback: [0, 0] },
      { zone: "inner", reach: 0.8, lot_gap: [1, 2], setback: [0, 1] },
      { zone: "outer", reach: 1, lot_gap: [1, 3], setback: [0, 3] },
    ],
    landmarks: [],
    buildings: [
      { prefab_id: "cottage", weight: 4 },
      { prefab_id: "thatched_cottage", weight: 4 },
      { prefab_id: "log_cabin", weight: 5 },
      { prefab_id: "stone_house", weight: 3 },
      { prefab_id: "brick_house", weight: 3, zones: ["core", "inner"] },
      { prefab_id: "tavern", weight: 1, zones: ["core"], most: 1 },
      { prefab_id: "bakery", weight: 0.8, zones: ["core"], most: 1 },
      { prefab_id: "blacksmith", weight: 0.9, zones: ["core", "inner"], most: 1 },
      { prefab_id: "watchtower", weight: 1, zones: ["core", "outer"], most: 1 },
      { prefab_id: "gazebo", weight: 0.5, zones: ["core", "inner"], most: 1 },
      { prefab_id: "village_green", weight: 0.6, zones: ["core", "inner"], most: 1 },
      { prefab_id: "cottage_garden", weight: 1.5, zones: ["inner", "outer"], most: 2 },
      { prefab_id: "vegetable_garden", weight: 1.5, zones: ["inner", "outer"], most: 2 },
      { prefab_id: "storehouse", weight: 0.8, zones: ["inner", "outer"], most: 1 },
      { prefab_id: "stable", weight: 1, zones: ["outer"], most: 1 },
      { prefab_id: "barn", weight: 1.5, zones: ["outer"], most: 1 },
      { prefab_id: "windmill", weight: 1.5, zones: ["outer"], most: 1 },
    ],
    building_count: [15, 18],
    max_back_path: 24,
    outskirts: {
      count: [3, 5],
      plots: [
        { prefab_id: "wheat_field", weight: 4, zones: ["outer"], most: 2 },
        { prefab_id: "animal_pen", weight: 3, zones: ["outer"], most: 2 },
        { prefab_id: "orchard", weight: 3, zones: ["outer"], most: 1 },
        { prefab_id: "hay_yard", weight: 2, zones: ["outer"], most: 1 },
        { prefab_id: "apiary", weight: 2, zones: ["outer"], most: 1 },
        { prefab_id: "lumber_yard", weight: 1.5, zones: ["outer"], most: 1 },
        { prefab_id: "vegetable_garden", weight: 2, zones: ["inner", "outer"], most: 1 },
        { prefab_id: "cottage_garden", weight: 1.5, zones: ["inner", "outer"], most: 1 },
        { prefab_id: "lily_pond", weight: 1.2, zones: ["inner", "outer"], most: 1 },
        { prefab_id: "graveyard", weight: 1.2, zones: ["inner", "outer"], most: 1 },
        { prefab_id: "wayside_shrine", weight: 1.5, zones: ["outer"], most: 1 },
      ],
      max_path: 16,
    },
    styles: ["thatch_and_plaster", "stone_and_brick", "timber_and_log"],
    residents: [
      { npc_type_id: "village_elder", chance: 1, homes: [] },
      { npc_type_id: "village_hunter", chance: 0.75, homes: ["log_cabin"] },
      {
        npc_type_id: "village_farmer",
        chance: 0.75,
        homes: ["barn", "windmill", "stable", "wheat_field", "orchard", "hay_yard", "animal_pen", "vegetable_garden", "apiary"],
      },
      { npc_type_id: "village_innkeeper", chance: 0.6, homes: ["tavern"] },
      { npc_type_id: "watch_captain", chance: 0.6, homes: ["watchtower"] },
    ],
    lamp_spacing: 8,
    streetscape: {
      square: { base: "GRAVEL", patch_below: 0.4 },
      // Metalled near the square, plain dirt further out
      roads: [
        { reach: 0.4, base: "DIRT", patch: "GRAVEL", patch_below: 0.52 },
        { reach: 1, base: "DIRT", patch: "GRAVEL", patch_below: 0.32 },
      ],
      lanes: [{ reach: 1, base: "DIRT", patch: "GRAVEL", patch_below: 0.3 }],
      benches: 3,
      square_pieces: 3,
      square_trees: [1, 1],
      gate: { height: 2, boundary: [3, 7] },
      lane_arches: 0,
    },
  },
  spawn_exclusion_chunk_radius: VILLAGE_SPAWN_EXCLUSION_CHUNKS,
  garrison: [],
  trigger_radius: 0,
  garrison_spawn_radius: 0,
  respawn_seconds: 0,
};

export default VILLAGE;

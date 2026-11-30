import type { IVillageStructureDefinition } from "../StructureType";
import { VILLAGE_SPAWN_EXCLUSION_CHUNKS } from "../structure-constants";

/**
 * A village out in the wilds: a well on a gravel square, two or three dirt
 * roads leading out, and the houses, barns and gardens of the people who
 * live there — its elder by the well, and as often as not its hunter,
 * farmer, innkeeper or watch captain before their own door, each with
 * quests for a passing hero. Lamp posts light its roads at night, and no
 * rift ever tears open inside it.
 */
export const VILLAGE: IVillageStructureDefinition = {
  structure_id: "village",
  layout: "village",
  display_name: "Village",
  description:
    "A village out in the wilds: a well on a gravel square, dirt roads leading out, and the cottages, barns, fields and gardens of the people who live there, its roads lit by lamp posts at night. Its elder keeps the square, and its hunter, farmer, innkeeper or watch captain may stand before their own door — each with work for a passing hero. The old stones keep the rifts away: none ever opens inside a village.",
  village: {
    square_half_size: 6,
    centrepiece: "water_well",
    centrepiece_offset: [0, 0],
    market_stalls: [0, 2],
    roads: [2, 3],
    road_half_width: 1,
    max_extent: 22,
    landmarks: [],
    buildings: [
      { prefab_id: "cottage", weight: 4 },
      { prefab_id: "thatched_cottage", weight: 4 },
      { prefab_id: "log_cabin", weight: 3 },
      { prefab_id: "stone_house", weight: 2 },
      { prefab_id: "brick_house", weight: 1 },
      { prefab_id: "barn", weight: 2 },
      { prefab_id: "wheat_field", weight: 3 },
      { prefab_id: "animal_pen", weight: 2 },
      { prefab_id: "apiary", weight: 1 },
      { prefab_id: "cottage_garden", weight: 2 },
      { prefab_id: "watchtower", weight: 1 },
      { prefab_id: "tavern", weight: 1 },
      { prefab_id: "gazebo", weight: 1 },
      { prefab_id: "windmill", weight: 1 },
    ],
    max_buildings: 9,
    residents: [
      { npc_type_id: "village_elder", chance: 1, homes: [] },
      { npc_type_id: "village_hunter", chance: 0.75, homes: ["log_cabin"] },
      { npc_type_id: "village_farmer", chance: 0.75, homes: ["barn", "windmill", "wheat_field", "animal_pen", "apiary"] },
      { npc_type_id: "village_innkeeper", chance: 0.6, homes: ["tavern"] },
      { npc_type_id: "watch_captain", chance: 0.6, homes: ["watchtower"] },
    ],
    lamp_spacing: 8,
  },
  spawn_exclusion_chunk_radius: VILLAGE_SPAWN_EXCLUSION_CHUNKS,
  garrison: [],
  trigger_radius: 0,
  garrison_spawn_radius: 0,
  respawn_seconds: 0,
};

export default VILLAGE;

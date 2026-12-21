// The prefab registry, assembled from one module per prefab.

import type { IPrefabDefinition, PrefabId } from "../PrefabType";
import { prefabIds } from "../PrefabType";
import { COTTAGE_PREFAB } from "./cottage";
import { LOG_CABIN_PREFAB } from "./log-cabin";
import { STONE_HOUSE_PREFAB } from "./stone-house";
import { BARN_PREFAB } from "./barn";
import { WATER_WELL_PREFAB } from "./water-well";
import { WATCHTOWER_PREFAB } from "./watchtower";
import { ANIMAL_PEN_PREFAB } from "./animal-pen";
import { WHEAT_FIELD_PREFAB } from "./wheat-field";
import { THATCHED_COTTAGE_PREFAB } from "./thatched-cottage";
import { BRICK_HOUSE_PREFAB } from "./brick-house";
import { TAVERN_PREFAB } from "./tavern";
import { VILLAGE_FOUNTAIN_PREFAB } from "./village-fountain";
import { MARKET_STALL_PREFAB } from "./market-stall";
import { WINDMILL_PREFAB } from "./windmill";
import { CHAPEL_PREFAB } from "./chapel";
import { APIARY_PREFAB } from "./apiary";
import { GAZEBO_PREFAB } from "./gazebo";
import { COTTAGE_GARDEN_PREFAB } from "./cottage-garden";
import { GOBLIN_CAMP_PREFAB, WIZARD_TOTEM_PREFAB } from "./structure-prefabs";
import { ABANDONED_CASTLE_PREFAB } from "./abandoned-castle";
import { ORCHARD_PREFAB } from "./orchard";
import { VEGETABLE_GARDEN_PREFAB } from "./vegetable-garden";
import { HAY_YARD_PREFAB } from "./hay-yard";
import { LILY_POND_PREFAB } from "./lily-pond";
import { GRAVEYARD_PREFAB } from "./graveyard";
import { VILLAGE_GREEN_PREFAB } from "./village-green";
import { LUMBER_YARD_PREFAB } from "./lumber-yard";
import { WAYSIDE_SHRINE_PREFAB } from "./wayside-shrine";
import { TOWNHOUSE_PREFAB } from "./townhouse";
import { BLACKSMITH_PREFAB } from "./blacksmith";
import { BAKERY_PREFAB } from "./bakery";
import { TOWN_HALL_PREFAB } from "./town-hall";
import { STABLE_PREFAB } from "./stable";
import { STOREHOUSE_PREFAB } from "./storehouse";

export const PREFABS: Record<PrefabId, IPrefabDefinition> = {
  cottage: COTTAGE_PREFAB,
  log_cabin: LOG_CABIN_PREFAB,
  stone_house: STONE_HOUSE_PREFAB,
  barn: BARN_PREFAB,
  water_well: WATER_WELL_PREFAB,
  watchtower: WATCHTOWER_PREFAB,
  animal_pen: ANIMAL_PEN_PREFAB,
  wheat_field: WHEAT_FIELD_PREFAB,
  thatched_cottage: THATCHED_COTTAGE_PREFAB,
  brick_house: BRICK_HOUSE_PREFAB,
  tavern: TAVERN_PREFAB,
  village_fountain: VILLAGE_FOUNTAIN_PREFAB,
  market_stall: MARKET_STALL_PREFAB,
  windmill: WINDMILL_PREFAB,
  chapel: CHAPEL_PREFAB,
  apiary: APIARY_PREFAB,
  gazebo: GAZEBO_PREFAB,
  cottage_garden: COTTAGE_GARDEN_PREFAB,
  goblin_camp: GOBLIN_CAMP_PREFAB,
  wizard_totem: WIZARD_TOTEM_PREFAB,
  abandoned_castle: ABANDONED_CASTLE_PREFAB,
  orchard: ORCHARD_PREFAB,
  vegetable_garden: VEGETABLE_GARDEN_PREFAB,
  hay_yard: HAY_YARD_PREFAB,
  lily_pond: LILY_POND_PREFAB,
  graveyard: GRAVEYARD_PREFAB,
  village_green: VILLAGE_GREEN_PREFAB,
  lumber_yard: LUMBER_YARD_PREFAB,
  wayside_shrine: WAYSIDE_SHRINE_PREFAB,
  townhouse: TOWNHOUSE_PREFAB,
  blacksmith: BLACKSMITH_PREFAB,
  bakery: BAKERY_PREFAB,
  town_hall: TOWN_HALL_PREFAB,
  stable: STABLE_PREFAB,
  storehouse: STOREHOUSE_PREFAB,
};

export function getPrefabDefinition(prefab_id: PrefabId): IPrefabDefinition {
  const definition: IPrefabDefinition | undefined = PREFABS[prefab_id];
  if (!definition) {
    throw new Error(`No such prefab: '${prefab_id}'`);
  }
  return definition;
}

export function listPrefabDefinitions(): readonly IPrefabDefinition[] {
  return prefabIds.map((prefab_id) => PREFABS[prefab_id]);
}

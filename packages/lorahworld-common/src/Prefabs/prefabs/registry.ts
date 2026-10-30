// The prefab registry, assembled from one module per prefab.

import type { IPrefabDefinition, PrefabId } from "../PrefabType";
import { prefabIds } from "../PrefabType";
import { COTTAGE_PREFAB } from "./cottage";
import { GOBLIN_CAMP_PREFAB, WIZARD_TOTEM_PREFAB } from "./structure-prefabs";
import { ABANDONED_CASTLE_PREFAB } from "./abandoned-castle";

export const PREFABS: Record<PrefabId, IPrefabDefinition> = {
  cottage: COTTAGE_PREFAB,
  goblin_camp: GOBLIN_CAMP_PREFAB,
  wizard_totem: WIZARD_TOTEM_PREFAB,
  abandoned_castle: ABANDONED_CASTLE_PREFAB,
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

// registry.ts
//
// Every objective a dungeon can set, and the helpers the simulation, the
// HUD and the wiki share: which roster monsters an objective targets and
// whether a dungeon's slain list meets it.

import type { IDungeonLayout, IDungeonMonsterSpawn } from "../DungeonLayout";
import {
  dungeonObjectiveIds,
  type DungeonObjectiveId,
  type IDungeonObjectiveDefinition,
} from "./DungeonObjective";
import SLAY_ALL_OBJECTIVE from "./slay-all";
import SLAY_BOSSES_OBJECTIVE from "./slay-bosses";

export const DUNGEON_OBJECTIVES: Readonly<Record<DungeonObjectiveId, IDungeonObjectiveDefinition>> = {
  slay_all: SLAY_ALL_OBJECTIVE,
  slay_bosses: SLAY_BOSSES_OBJECTIVE,
};

export function getDungeonObjectiveDefinition(
  objective_id: DungeonObjectiveId,
): IDungeonObjectiveDefinition {
  const definition: IDungeonObjectiveDefinition | undefined = DUNGEON_OBJECTIVES[objective_id];
  if (!definition) {
    throw new Error(`Unknown dungeon objective: '${String(objective_id)}'`);
  }
  return definition;
}

export function listDungeonObjectiveDefinitions(): IDungeonObjectiveDefinition[] {
  return dungeonObjectiveIds.map((id) => getDungeonObjectiveDefinition(id));
}

/** The roster monsters an objective asks to be slain in a layout. */
export function dungeonObjectiveTargets(
  objective_id: DungeonObjectiveId,
  layout: Pick<IDungeonLayout, "monsters">,
): IDungeonMonsterSpawn[] {
  return getDungeonObjectiveDefinition(objective_id).targets(layout);
}

/** Whether every target of the objective is among the slain. */
export function isDungeonObjectiveMet(
  objective_id: DungeonObjectiveId,
  layout: Pick<IDungeonLayout, "monsters">,
  slain_spawn_ids: readonly number[],
): boolean {
  const slain = new Set<number>(slain_spawn_ids);
  return dungeonObjectiveTargets(objective_id, layout).every((target) =>
    slain.has(target.spawn_id),
  );
}

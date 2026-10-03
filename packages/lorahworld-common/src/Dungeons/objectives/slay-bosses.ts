// slay-bosses.ts
//
// Strike at the head: only the dungeon's bosses (the roster monsters marked
// `boss`) have to die for the way out to open — whatever else still prowls
// the halls can be fought or left behind. The Demon King's Castle opens
// once its king falls.

import type { IDungeonObjectiveDefinition } from "./DungeonObjective";
import { nameDungeonTargets, nameDungeonTargetsCapitalised } from "./name-dungeon-targets";

export const SLAY_BOSSES_OBJECTIVE: IDungeonObjectiveDefinition = {
  objective_id: "slay_bosses",
  display_name: "Slay the boss",
  description:
    "The way out opens the moment the dungeon's boss falls — the rest of its monsters can be fought or slipped past.",
  targets: (layout) => layout.monsters.filter((monster) => monster.boss),
  describeGoal: (remaining) => `Slay ${nameDungeonTargets(remaining)} to open the way out.`,
  describeCompletion: (dungeon_name, targets) =>
    `${nameDungeonTargetsCapitalised(targets)} ${targets.length === 1 ? "has" : "have"} fallen! ${dungeon_name} is conquered — a rift back to the surface has opened.`,
};

export default SLAY_BOSSES_OBJECTIVE;

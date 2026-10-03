// slay-all.ts
//
// The classic objective: every monster of the roster has to die before the
// way out opens. Every dungeon but the castle asks this.

import type { IDungeonObjectiveDefinition } from "./DungeonObjective";

export const SLAY_ALL_OBJECTIVE: IDungeonObjectiveDefinition = {
  objective_id: "slay_all",
  display_name: "Slay every monster",
  description: "The way out only opens once every monster in the dungeon is dead.",
  targets: (layout) => [...layout.monsters],
  describeGoal: (remaining) =>
    `Slay the ${remaining.length} monster${remaining.length === 1 ? "" : "s"} lurking here to open the way out.`,
  describeCompletion: (dungeon_name) =>
    `${dungeon_name} is cleared! A rift back to the surface has opened.`,
};

export default SLAY_ALL_OBJECTIVE;

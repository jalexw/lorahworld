// DungeonObjective.ts
//
// What a dungeon asks of the adventurers before it lets them out: the win
// condition its exit rift waits on. Objectives are data like the dungeons
// themselves — each one names the roster monsters that have to die
// (`targets`) and words the goal and its completion for the chat, the HUD
// and the wiki. A dungeon type picks one (`IDungeonTypeDefinition.objective`).

import type { MobTypeId } from "@/Combat/MobType";
import type { IDungeonLayout, IDungeonMonsterSpawn } from "../DungeonLayout";

export const dungeonObjectiveIds = [
  "slay_all",
  "slay_bosses",
] as const satisfies readonly string[];

export type DungeonObjectiveId = (typeof dungeonObjectiveIds)[number];

export function isDungeonObjectiveId(value: unknown): value is DungeonObjectiveId {
  return (
    typeof value === "string" &&
    (dungeonObjectiveIds as readonly string[]).includes(value)
  );
}

export interface IDungeonObjectiveDefinition {
  readonly objective_id: DungeonObjectiveId;
  /** What the wiki calls it ("Slay the boss"). */
  readonly display_name: string;
  /** The wiki's sentence on it. */
  readonly description: string;
  /** The roster monsters that must all be slain for the way out to open. */
  targets(layout: Pick<IDungeonLayout, "monsters">): IDungeonMonsterSpawn[];
  /**
   * The goal as a sentence ("Slay the Demon King to open the way out."),
   * from the mob types of the targets still standing (one per monster).
   */
  describeGoal(remaining: readonly MobTypeId[]): string;
  /** The chat line once it is met, from the dungeon's name and the targets' mob types. */
  describeCompletion(dungeon_name: string, targets: readonly MobTypeId[]): string;
}

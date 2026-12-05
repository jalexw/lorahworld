// broadcast-quests.ts
//
// The quests' part of the post-tick broadcast (see
// @lorahworld/common/Quests): each player whose quest log changed this tick
// — or who just arrived, which their join logs — hears it whole
// (`questLog`, once a tick however much changed), and the quest lines for
// their chat as `serverMessage`s.

import { playerQuestLog, type TQuestLogEntry } from "@lorahworld/common/GameState";
import type { IBroadcastContext } from "./broadcast-context";
import { sendServerMessage } from "./server-message";

export type IQuestBroadcastOpts = Pick<
  IBroadcastContext,
  "broadcaster" | "state" | "world_id" | "server_tick" | "timestamp"
>;

/** Tell each player of their quests' changes this tick. */
export function broadcastQuestLog(opts: IQuestBroadcastOpts, entries: readonly TQuestLogEntry[]): void {
  const { broadcaster, state, world_id, server_tick } = opts;
  const changed = new Set<string>();
  for (const entry of entries) {
    if (!state.users.includes(entry.uid)) {
      continue; // left this tick
    }
    if (entry.kind === "questLogUpdated") {
      changed.add(entry.uid);
    } else {
      sendServerMessage(opts, entry.message, entry.uid);
    }
  }
  for (const uid of changed) {
    const log = playerQuestLog(state, uid);
    broadcaster.questLog(
      {
        type: "questLog",
        world: world_id,
        active: log.active.map((entry) => ({ quest_id: entry.quest_id, progress: entry.progress })),
        completed: [...log.completed],
        server_tick,
      },
      uid,
    );
  }
}

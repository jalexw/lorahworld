// broadcast-tutorial.ts
//
// The tutorial's part of the post-tick broadcast (tutorial world only):
// the lines its steps wrote for one player's chat, each player's place in
// the tutorial (`tutorialStatus`, to them alone) whenever it changed, and
// the greeting a player arriving in it gets with their place.

import type {
  ILorahworldServerGameState,
  TTutorialLogEntry,
} from "@lorahworld/common/GameState";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";

/** What a player arriving in the tutorial is told first. */
export const TUTORIAL_GREETING =
  "You wake in a meadow in Hollowmere, a hidden vale, where a rift flickered shut last night. The Demon King has woken, and his monsters pour through the rifts — but you are no monster. Follow the steps at the top of the screen: once you are through, a rift will take you out into the world." as const satisfies string;

export interface ITutorialBroadcastOpts {
  broadcaster: IGameTickStateBroadcaster;
  state: ILorahworldServerGameState;
  world_id: string;
  server_tick: number;
  timestamp: number;
}

export interface ITutorialBroadcasts {
  /** The tick's tutorial log: chat lines, and the places that changed. */
  broadcastTutorialLog(entries: readonly TTutorialLogEntry[]): void;
  /** Greet a player who just joined the tutorial with their place in it. */
  greetTutorialArrival(uid: string): void;
}

export function createTutorialBroadcasts(opts: ITutorialBroadcastOpts): ITutorialBroadcasts {
  const { broadcaster, state, world_id, server_tick, timestamp } = opts;

  function sendMessage(uid: string, message: string): void {
    broadcaster.serverMessage({ type: "serverMessage", server_timestamp: timestamp, message }, uid);
  }

  function sendStatus(uid: string): void {
    const progress = state.tutorial?.progress[uid];
    if (!progress) {
      return;
    }
    broadcaster.tutorialStatus(
      {
        type: "tutorialStatus",
        world: world_id,
        step_id: progress.step_id,
        defeated: progress.defeated,
        server_tick,
        server_timestamp: timestamp,
      },
      uid,
    );
  }

  return {
    broadcastTutorialLog(entries: readonly TTutorialLogEntry[]): void {
      // Once a tick per player, however many dummies they knocked down
      const progressed = new Set<string>();
      for (const entry of entries) {
        if (entry.kind === "tutorialProgress") {
          progressed.add(entry.uid);
        } else {
          sendMessage(entry.uid, entry.message);
        }
      }
      for (const uid of progressed) {
        sendStatus(uid);
      }
    },
    greetTutorialArrival(uid: string): void {
      if (!state.tutorial?.progress[uid]) {
        return;
      }
      sendMessage(uid, TUTORIAL_GREETING);
      sendStatus(uid);
    },
  };
}

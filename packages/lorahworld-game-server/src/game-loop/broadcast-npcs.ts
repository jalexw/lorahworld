// broadcast-npcs.ts
//
// The NPCs' part of the post-tick broadcast: every NPC of the world to a
// player arriving in it (`npcsInWorld`, when it has any) — and to everyone
// whenever they change (villagers coming out or going home) —, and where
// each player's conversation now stands (`npcDialog`, to them alone).

import type {
  ILorahworldServerGameState,
  TNpcLogEntry,
} from "@lorahworld/common/GameState";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";

export interface INpcBroadcastOpts {
  broadcaster: IGameTickStateBroadcaster;
  state: ILorahworldServerGameState;
  world_id: string;
  server_tick: number;
}

export interface INpcBroadcasts {
  /** The tick's conversations: each node shown, each talk ended. */
  broadcastNpcLog(entries: readonly TNpcLogEntry[]): void;
  /** Show a player who just arrived the world's NPCs. */
  greetNpcArrival(uid: string): void;
}

export function createNpcBroadcasts(opts: INpcBroadcastOpts): INpcBroadcasts {
  const { broadcaster, state, world_id, server_tick } = opts;
  function sendNpcs(uid: string): void {
    broadcaster.npcsInWorld(
      {
        type: "npcsInWorld",
        world: world_id,
        npcs: Object.values(state.npcs ?? {}).map((npc) => ({
          npc_id: npc.npc_id,
          npc_type_id: npc.npc_type_id,
          position: [npc.position[0], npc.position[1], npc.position[2]],
          facing_yaw: npc.facing_yaw,
        })),
        server_tick,
      },
      uid,
    );
  }

  return {
    broadcastNpcLog(entries: readonly TNpcLogEntry[]): void {
      // However many changed this tick, everyone hears the world's NPCs once
      if (entries.some((entry) => entry.kind === "npcsChanged")) {
        for (const uid of state.users) {
          sendNpcs(uid);
        }
      }
      for (const entry of entries) {
        if (entry.kind !== "npcDialog") {
          continue;
        }
        if (!state.users.includes(entry.uid)) {
          continue; // left this tick
        }
        broadcaster.npcDialog(
          {
            type: "npcDialog",
            world: world_id,
            npc_id: entry.npc_id,
            node_id: entry.node_id,
            choices: [...entry.choices],
            server_tick,
          },
          entry.uid,
        );
      }
    },
    greetNpcArrival(uid: string): void {
      if (Object.keys(state.npcs ?? {}).length > 0) {
        sendNpcs(uid);
      }
    },
  };
}

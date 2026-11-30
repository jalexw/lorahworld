// npc-dialog-helpers.ts
//
// Talking to NPCs in tests the way a client would: step up to them, talk,
// and pick replies by their words.

import type LorahworldServerGameStateBuilder from "@/GameState/game-state-builder";
import type { TNpcDialogLogEntry } from "@/GameState/simulation/npcs/npc-log";
import { getNpcTypeDefinition } from "@/Npcs/registry";
import { getDialogNode } from "@/Npcs/dialog/dialog-conditions";

/** Put a player at an NPC's side (within earshot). */
export function standBesideNpc(builder: LorahworldServerGameStateBuilder, uid: string, npc_id: string): void {
  const state = builder.exportState();
  const npc = state.npcs?.[npc_id];
  if (!npc) {
    throw new Error(`No NPC '${npc_id}' in the world`);
  }
  state.player_positions[uid]!.position = [npc.position[0] + 1, npc.position[1], npc.position[2]];
}

/**
 * Talk to an NPC (from where the player stands) and pick these replies in
 * turn, by their words; throws if one is not offered. Returns the dialog
 * log: every node shown, and the end.
 */
export function talkThrough(
  builder: LorahworldServerGameStateBuilder,
  uid: string,
  npc_id: string,
  replies: readonly string[] = [],
): TNpcDialogLogEntry[] {
  const npc = builder.exportState().npcs?.[npc_id];
  if (!npc) {
    throw new Error(`No NPC '${npc_id}' in the world`);
  }
  const dialog = getNpcTypeDefinition(npc.npc_type_id).dialog;
  const log: TNpcDialogLogEntry[] = [];
  const dialogEntries = (): TNpcDialogLogEntry[] =>
    builder.drainNpcLog().filter((entry): entry is TNpcDialogLogEntry => entry.kind === "npcDialog");
  builder.applyTalkToNpc({ type: "talkToNpc", uid, npc_id, timestamp: 0 });
  log.push(...dialogEntries());
  for (const reply of replies) {
    const shown = log[log.length - 1];
    if (!shown || shown.node_id === null) {
      throw new Error(`Not talking to '${npc_id}' when replying '${reply}'`);
    }
    const node = getDialogNode(dialog, shown.node_id)!;
    const choice: number = node.choices.findIndex((candidate) => candidate.text === reply);
    if (choice < 0 || !shown.choices.includes(choice)) {
      throw new Error(`'${reply}' is not offered at '${npc_id}'s '${shown.node_id}'`);
    }
    builder.applyChooseDialogOption({
      type: "chooseDialogOption",
      uid,
      npc_id,
      node_id: shown.node_id,
      choice,
      timestamp: 0,
    });
    log.push(...dialogEntries());
  }
  return log;
}

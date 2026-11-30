// apply-npc-dialog.ts
//
// Talking to NPCs (see `@/Npcs`), server-side: the server alone walks each
// conversation. `talkToNpc` begins one — at the node of the NPC's dialog
// the player's circumstances pick — for a living player who interacts
// (not a spectator) within earshot of an NPC of the world;
// `chooseDialogOption` takes a reply only to the node the player was
// shown and only one they were offered, does its actions, and shows the
// next node or ends the talk. A reply picked out of earshot (or by a
// player since killed) ends the talk instead. Every change is logged for
// the broadcast to tell the player.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { TalkToNpcRequest } from "@/SocketEvents/TalkToNpcRequest";
import type { ChooseDialogOptionRequest } from "@/SocketEvents/ChooseDialogOptionRequest";
import type { ServerNpcState } from "@/Npcs/ServerNpcState";
import { getNpcTypeDefinition } from "@/Npcs/registry";
import { isWithinNpcTalkReach } from "@/Npcs/npc-reach";
import type { IDialogDefinition, IDialogNode } from "@/Npcs/dialog/DialogDefinition";
import {
  availableDialogChoices,
  dialogEntryNodeId,
  getDialogNode,
} from "@/Npcs/dialog/dialog-conditions";
import isPlayerAlive from "../../isPlayerAlive";
import { getPlayerGameModeDefinition } from "../apply-admin-set-game-mode";
import type { TNpcLogEntry } from "./npc-log";
import { dialogContextFor } from "./npc-dialog-context";
import { runDialogActions, type INpcDialogActionOpts } from "./npc-dialog-actions";

export interface INpcDialogOpts extends INpcDialogActionOpts {
  log: (entry: TNpcLogEntry) => void;
}

/** The NPC a player may talk to now, or null (no such NPC, dead, a spectator, out of earshot). */
function npcInEarshot(
  state: ILorahworldServerGameState,
  uid: string,
  npc_id: string,
): ServerNpcState | null {
  const npc: ServerNpcState | undefined = state.npcs?.[npc_id];
  const movement = state.player_positions[uid];
  if (
    !npc ||
    !movement ||
    !isPlayerAlive(state, uid) ||
    !getPlayerGameModeDefinition(state, uid).interacts ||
    !isWithinNpcTalkReach(movement.position, npc.position)
  ) {
    return null;
  }
  return npc;
}

/** Show a player a node (and the replies they are offered there). */
function showNode(
  opts: INpcDialogOpts,
  uid: string,
  npc_id: string,
  dialog: IDialogDefinition,
  node_id: string,
): void {
  const node: IDialogNode | null = getDialogNode(dialog, node_id);
  if (!node) {
    endConversation(opts, uid, npc_id);
    return;
  }
  (opts.state.npc_conversations ??= {})[uid] = { npc_id, node_id };
  opts.log({
    kind: "npcDialog",
    uid,
    npc_id,
    node_id,
    choices: availableDialogChoices(node, dialogContextFor(opts.state, uid)),
  });
}

function endConversation(opts: INpcDialogOpts, uid: string, npc_id: string): void {
  if (opts.state.npc_conversations) {
    delete opts.state.npc_conversations[uid];
  }
  opts.log({ kind: "npcDialog", uid, npc_id, node_id: null, choices: [] });
}

/** Begin (or begin afresh) a player's talk with an NPC. Returns whether it began. */
export function resolveTalkToNpc(opts: INpcDialogOpts, request: TalkToNpcRequest): boolean {
  const { state } = opts;
  const npc: ServerNpcState | null = npcInEarshot(state, request.uid, request.npc_id);
  if (!npc) {
    return false;
  }
  const dialog: IDialogDefinition = getNpcTypeDefinition(npc.npc_type_id).dialog;
  showNode(opts, request.uid, npc.npc_id, dialog, dialogEntryNodeId(dialog, dialogContextFor(state, request.uid)));
  return true;
}

/** Take a player's reply. Returns whether it was taken. */
export function resolveChooseDialogOption(
  opts: INpcDialogOpts,
  request: ChooseDialogOptionRequest,
): boolean {
  const { state } = opts;
  const { uid, npc_id } = request;
  const conversation = state.npc_conversations?.[uid];
  if (!conversation || conversation.npc_id !== npc_id || conversation.node_id !== request.node_id) {
    return false;
  }
  const npc: ServerNpcState | null = npcInEarshot(state, uid, npc_id);
  if (!npc) {
    endConversation(opts, uid, npc_id);
    return false;
  }
  const dialog: IDialogDefinition = getNpcTypeDefinition(npc.npc_type_id).dialog;
  const node: IDialogNode | null = getDialogNode(dialog, conversation.node_id);
  const choice = node?.choices[request.choice];
  if (
    !node ||
    !choice ||
    !availableDialogChoices(node, dialogContextFor(state, uid)).includes(request.choice)
  ) {
    return false;
  }
  runDialogActions(opts, uid, choice.actions ?? []);
  if (choice.next === null) {
    endConversation(opts, uid, npc_id);
  } else {
    showNode(opts, uid, npc_id, dialog, choice.next);
  }
  return true;
}

/** End every talk with an NPC who is leaving the world (a villager dismissed). */
export function forgetNpcConversationsWith(
  state: Pick<ILorahworldServerGameState, "npc_conversations">,
  npc_id: string,
): void {
  for (const [uid, conversation] of Object.entries(state.npc_conversations ?? {})) {
    if (conversation.npc_id === npc_id) {
      delete state.npc_conversations![uid];
    }
  }
}

/** Forget a leaving (or dying) player's talk, if any. */
export function forgetNpcConversation(
  state: Pick<ILorahworldServerGameState, "npc_conversations">,
  uid: string,
): void {
  if (state.npc_conversations) {
    delete state.npc_conversations[uid];
  }
}

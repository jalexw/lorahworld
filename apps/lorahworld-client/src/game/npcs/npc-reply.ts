"use client";

// npc-reply.ts
//
// Answering an NPC: sending the reply picked (a click or tap on it, its
// number key, or a gamepad's confirm on the highlighted one) as a
// `chooseDialogOption`, then closing the panel at once on a reply that
// ends the talk — handing the mouse back to looking around — or waiting
// for the server's next node.

import type GameServerConnection from "@/lib/GameServerConnection";
import useNpcDialogStore from "@/stores/useNpcDialogStore";
import useNpcsStore from "@/stores/useNpcsStore";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import { requestGamePointerLock } from "@/game/controls/game-canvas-pointer-lock";
import {
  describeNpcDialog,
  type INpcDialogReplyView,
  type INpcDialogView,
} from "./npc-dialog-view";

/** Send `reply`; whether it went (not with nothing shown, or a reply already waiting). */
export function chooseNpcReply(
  connection: GameServerConnection | null,
  uid: string,
  reply: Pick<INpcDialogReplyView, "choice" | "ends">,
): boolean {
  const dialog = useNpcDialogStore.getState();
  if (!dialog.shown || dialog.awaiting_reply) {
    return false;
  }
  connection?.chooseDialogOption({
    type: "chooseDialogOption",
    uid,
    npc_id: dialog.shown.npc_id,
    node_id: dialog.shown.node_id,
    choice: reply.choice,
    timestamp: Date.now(),
  });
  if (reply.ends) {
    dialog.closeDialog();
    requestGamePointerLock();
  } else {
    dialog.markAwaitingReply();
  }
  return true;
}

/** What the dialog panel shows for the conversation open now, or null. */
export function readNpcDialogView(): INpcDialogView | null {
  const shown = useNpcDialogStore.getState().shown;
  const npc = shown ? useNpcsStore.getState().npcs[shown.npc_id] : undefined;
  if (!shown || !npc) {
    return null;
  }
  return describeNpcDialog(
    shown,
    npc.npc_type_id,
    useSelectedCharacterStore.getState().character?.name ?? null,
  );
}

/** Send the reply the highlight rests on (a gamepad's confirm); whether one went. */
export function chooseHighlightedNpcReply(connection: GameServerConnection | null, uid: string): boolean {
  const reply = readNpcDialogView()?.replies[useNpcDialogStore.getState().highlighted];
  return reply ? chooseNpcReply(connection, uid, reply) : false;
}

// npc-dialog-view.ts
//
// What the dialog panel shows for the node of an NPC's dialog the server
// put up: who speaks (their name and title), what they say (the player's
// name filled in) and the replies offered — each with the number key that
// picks it and whether it ends the talk. Pure, so it is tested without a
// DOM.

import {
  fillDialogText,
  getDialogNode,
  getNpcTypeDefinition,
  type NpcTypeId,
} from "@lorahworld/common/Npcs";

export interface INpcDialogReplyView {
  /** Its index in the node's choices (what `chooseDialogOption` names). */
  choice: number;
  /** The number key that picks it ("1" for the first offered). */
  key: string;
  text: string;
  /** Whether picking it ends the talk. */
  ends: boolean;
}

export interface INpcDialogView {
  speaker: string;
  title: string;
  lines: string[];
  replies: INpcDialogReplyView[];
}

export function describeNpcDialog(
  shown: { node_id: string; choices: readonly number[] },
  npc_type_id: NpcTypeId,
  player_name: string | null | undefined,
): INpcDialogView | null {
  const npc = getNpcTypeDefinition(npc_type_id);
  const node = getDialogNode(npc.dialog, shown.node_id);
  if (!node) {
    return null;
  }
  const replies: INpcDialogReplyView[] = [];
  for (const choice of shown.choices) {
    const definition = node.choices[choice];
    if (!definition) {
      continue;
    }
    replies.push({
      choice,
      key: String(replies.length + 1),
      text: fillDialogText(definition.text, player_name),
      ends: definition.next === null,
    });
  }
  return {
    speaker: npc.display_name,
    title: npc.title,
    lines: node.lines.map((line) => fillDialogText(line, player_name)),
    replies,
  };
}

/** The reply a number key picks, if any. */
export function replyForKey(view: Pick<INpcDialogView, "replies">, key: string): INpcDialogReplyView | null {
  return view.replies.find((reply) => reply.key === key) ?? null;
}

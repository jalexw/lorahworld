// npc-target-hint.ts
//
// What the HUD says under the crosshair while it rests on an NPC within
// reach: their name, and how to talk to them — a right click, or the touch
// controls' Use button. Pure.

import { getNpcTypeDefinition, type NpcTypeId } from "@lorahworld/common/Npcs";

export interface INpcTargetHint {
  /** "Elder Maren". */
  title: string;
  /** "Right click to talk". */
  action: string;
}

export function describeNpcTarget(npc_type_id: NpcTypeId, touch: boolean): INpcTargetHint {
  return {
    title: getNpcTypeDefinition(npc_type_id).display_name,
    action: touch ? "Tap Use to talk" : "Right click to talk",
  };
}

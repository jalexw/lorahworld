"use client";

// npc-controls.ts
//
// The right click's (and the touch Use button's) talking half: if the
// crosshair rests on an NPC within reach, ask the server to talk to them —
// ahead of opening a chest or using whatever is held. The server answers
// with the dialog's first node (`npcDialog`), which opens the panel.

import { NPC_TALK_REACH, type ServerNpcState } from "@lorahworld/common/Npcs";
import { computeAimSight, raycastAimSight } from "@/game/world/blocks/aimed-block-target";
import useNpcsStore from "@/stores/useNpcsStore";
import type GameServerConnection from "@/lib/GameServerConnection";
import { pickAimedNpc } from "./npc-aim";

/** The NPC the local player's crosshair rests on (within reach), or null. */
export function findAimedNpc(uid: string): ServerNpcState | null {
  const npcs = Object.values(useNpcsStore.getState().npcs);
  if (npcs.length === 0) {
    return null;
  }
  const sight = computeAimSight(uid);
  if (!sight) {
    return null;
  }
  const blocker = raycastAimSight(sight, NPC_TALK_REACH + 1);
  return pickAimedNpc({
    origin: sight.origin,
    direction: sight.direction,
    player: sight.player,
    npcs,
    blocked_at: blocker ? blocker.distance : null,
  });
}

/** Talk to the aimed NPC; false (and nothing sent) when none is aimed at. */
export function talkToAimedNpc(uid: string, connection: GameServerConnection | null): boolean {
  const npc = findAimedNpc(uid);
  if (!npc) {
    return false;
  }
  connection?.talkToNpc({
    type: "talkToNpc",
    uid,
    npc_id: npc.npc_id,
    timestamp: Date.now(),
  });
  return true;
}

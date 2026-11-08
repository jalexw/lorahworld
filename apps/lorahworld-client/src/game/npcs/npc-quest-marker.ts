// npc-quest-marker.ts
//
// Who has something for the player: the NPC their tutorial step sends them
// to talk to (a `talk` goal), who wears a gold "!" over their head. Pure,
// from the tutorial status the server last announced.

import { getTutorialStepDefinition } from "@lorahworld/common/Tutorial";
import type { NpcTypeId } from "@lorahworld/common/Npcs";
import type { AnnounceTutorialStatusEvent } from "@lorahworld/common/SocketEvents";

/** The NPC type the player's step waits on them to talk to, or null. */
export function questNpcTypeId(
  status: Pick<AnnounceTutorialStatusEvent, "step_id"> | null,
): NpcTypeId | null {
  if (!status) {
    return null;
  }
  const goal = getTutorialStepDefinition(status.step_id).goal;
  return goal.kind === "talk" ? goal.npc_type_id : null;
}

// forget-out-of-range.ts
//
// Forget the players and mobs the server says went out of range of the
// local player (`entitiesOutOfRange`): it stops sending where they are
// until they come back, so leaving them in the stores would keep them
// standing frozen where they were last seen. Like a spectator going unseen
// (useHandlePlayerStateUpdatedEvent), a player is forgotten only as far as
// where they are — their movement entry, which is what draws them, and an
// emote they were acting out; what they look like, wear, hold and are
// called stays, so they are drawn whole the moment they come back into
// range. A mob is dropped as a despawn would drop it, with no death effect.
// An event from another world (in flight across a swap) is ignored.

import type { AnnounceEntitiesOutOfRangeEvent } from "@lorahworld/common/SocketEvents";
import useMobsStore from "@/stores/useMobsStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerEmotesStore from "@/stores/usePlayerEmotesStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";

export function forgetEntitiesOutOfRange(
  event: AnnounceEntitiesOutOfRangeEvent,
  localUid: string,
): void {
  const joined = useJoinedWorldStore.getState().world;
  if (joined !== null && event.world !== joined) {
    return;
  }
  for (const mob_id of event.mobs) {
    useMobsStore.getState().removeMob(mob_id);
  }
  for (const uid of event.players) {
    // The local player is never out of their own range
    if (uid === localUid) {
      continue;
    }
    if (usePlayerMovementsStore.getState().player_positions[uid]) {
      usePlayerMovementsStore.getState().clearPlayerMovement(uid);
    }
    usePlayerEmotesStore.getState().stopEmote(uid);
  }
}

"use client";

// portal-placement.ts
//
// Where a PORTAL block about to be placed leads: the destination the chat's
// `/portal` set (see usePortalDestinationStore), refused with a toast when
// none is set or it names the world the portal would stand in — the
// server's own rule, mirrored so the doomed placement is skipped instead of
// flashing and rolling back. Shared by the hotbar's placement and the map
// editor's palette.

import usePortalDestinationStore from "@/stores/usePortalDestinationStore";
import usePlayerSpawnDetailsStore from "@/stores/usePlayerSpawnDetailsStore";

export type TNotify = (opts: { title: string; description: string }) => void;

/** The destination a portal placed now would lead to, or null (after saying why) when it cannot. */
export function resolvePortalPlacementDestination(uid: string, notify: TNotify): string | null {
  const destination = usePortalDestinationStore.getState().destination;
  if (!destination) {
    notify({
      title: "No portal destination set",
      description: "Use /portal <world_id> in chat to choose the world your portals lead to.",
    });
    return null;
  }
  const currentWorldId =
    usePlayerSpawnDetailsStore.getState().player_spawn_details[uid]?.world ?? null;
  if (currentWorldId !== null && destination === currentWorldId) {
    notify({
      title: "Portal cannot lead here",
      description: `You are already in world '${destination}' — pick a different destination with /portal <world_id>.`,
    });
    return null;
  }
  return destination;
}

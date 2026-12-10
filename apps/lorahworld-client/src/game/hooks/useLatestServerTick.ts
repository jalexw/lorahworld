"use client";

// useLatestServerTick.ts
//
// "Now", in server ticks, for a countdown the HUD reads on an interval (a
// status effect's seconds left, the respawn): the tick of the latest
// `timeSync` from the world the client is in, which the server sends every
// tick. A player's own state is no clock — it is only sent when it changes
// (see the game server's interest/), so its tick stands still while, say,
// a dead player waits to respawn.

import { useCallback, useContext } from "react";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import { ServerTimeSyncStoreContext } from "@/contexts/ServerTimeSyncStoreContext";
import type TimeSyncEventsStore from "@/lib/TimeSyncEventsStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";

/** The tick of the latest time sync heard from `world`, or null before any. */
export function latestServerTick(
  store: Pick<TimeSyncEventsStore, "getLatestEvent"> | null,
  world: WorldId | null,
): number | null {
  if (!store || world === null) {
    return null;
  }
  return store.getLatestEvent(world)?.server_tick ?? null;
}

/**
 * A function reading the latest server tick of the joined world (null
 * before any time sync, or outside the game's time sync provider).
 */
export default function useLatestServerTick(): () => number | null {
  const storeRef = useContext(ServerTimeSyncStoreContext);
  return useCallback(
    (): number | null =>
      latestServerTick(storeRef?.current ?? null, useJoinedWorldStore.getState().world),
    [storeRef],
  );
}

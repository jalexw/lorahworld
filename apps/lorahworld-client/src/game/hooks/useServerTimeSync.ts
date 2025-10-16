"use client";

import { ServerTimeSyncStoreContext } from "@/contexts/ServerTimeSyncStoreContext";
import type TimeSyncEventsStore from "@/lib/TimeSyncEventsStore";
import { type RefObject, useContext } from "react";

export default function useServerTimeSync(): RefObject<TimeSyncEventsStore | null> {
  const store = useContext(ServerTimeSyncStoreContext);
  if (!store) {
    throw new Error(
      "Failed to load reference to ServerTimeSyncStore via context!",
    );
  }
  return store;
}

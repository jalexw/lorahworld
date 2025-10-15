"use client";

import { ServerTimeSyncStoreContext } from "@/contexts/ServerTimeSyncStoreContext";
import useHandleTimeSyncEvent from "@/game/hooks/useHandleTimeSyncEvent";
import useDebug from "@/hooks/useDebug";
import TimeSyncEventsStore from "@/lib/TimeSyncEventsStore";
import type { TimeSyncEvent } from "@lorahworld/common/SocketEvents";
import {
  useCallback,
  useRef,
  type PropsWithChildren,
  type ReactElement,
} from "react";

const VERBOSE_TIME_SYNC_EVENTS_HANDLING = false as const satisfies boolean;

export default function TimeSyncProvider({
  children,
}: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();
  const storeRef = useRef<TimeSyncEventsStore | null>(null);

  const onTimeSyncEvent = useCallback((e: TimeSyncEvent): void => {
    if (!storeRef.current) {
      storeRef.current = new TimeSyncEventsStore();
    }
    if (debug && VERBOSE_TIME_SYNC_EVENTS_HANDLING) {
      console.log(
        "[TimeSyncProvider] Received time synchronization event: ",
        e,
      );
    }
    storeRef.current.storeEvent(e);
    return;
  }, []);

  useHandleTimeSyncEvent(onTimeSyncEvent);

  return (
    <ServerTimeSyncStoreContext.Provider value={storeRef}>
      {children}
    </ServerTimeSyncStoreContext.Provider>
  );
}

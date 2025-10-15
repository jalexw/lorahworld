"use client";

import { useEffect, useMemo } from "react";
import useGameConnection from "@/game/hooks/useGameConnection";
import useDebug from "@/hooks/useDebug";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import {
  createTimeSyncEventSchema,
  type TimeSyncEvent,
} from "@lorahworld/common/SocketEvents";
import { z } from "zod";

function useHandleTimeSyncEvent(handler: (e: TimeSyncEvent) => void): void {
  const debug = useDebug();
  const connection = useGameConnection();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const timeSyncEventSchema = useMemo(() => createTimeSyncEventSchema(z), []);

  useEffect(() => {
    let cancel: boolean = false;

    function onTimeSync(e: TimeSyncEvent): void {
      if (cancel) return;
      const parsed = timeSyncEventSchema.safeParse(e);
      if (!parsed.success) {
        console.error("Bad Time Sync Event: ", parsed.error);
        return;
      }
      handler(parsed.data);
      if (!loading.timeSync) {
        setLoading((state) => ({ ...state, timeSync: true }));
      }
      return;
    }

    connection.io.on("timeSync", onTimeSync);

    const unsubscribe = (): void => {
      cancel = true;
      connection.io.off("timeSync", onTimeSync);
    };
    return unsubscribe;
  }, [connection, debug, loading.timeSync, setLoading]);
}

export { useHandleTimeSyncEvent, useHandleTimeSyncEvent as default };

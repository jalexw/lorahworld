"use client";

import { useEffect, useMemo } from "react";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useDebug from "@/hooks/useDebug";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import {
  createWorldTimeSyncEventSchema,
  type WorldTimeSyncEvent,
} from "@lorahworld/common/SocketEvents";
import { z } from "zod";

function useHandleWorldTimeSyncEvent(handler: (e: WorldTimeSyncEvent) => void): void {
  const debug = useDebug();
  const connectionRef = useGameServerConnectionRef();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const timeSyncEventSchema = useMemo(() => createWorldTimeSyncEventSchema(z), []);

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onTimeSync(e: WorldTimeSyncEvent): void {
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
  }, [debug, loading.timeSync, setLoading]);
}

export { useHandleWorldTimeSyncEvent, useHandleWorldTimeSyncEvent as default };

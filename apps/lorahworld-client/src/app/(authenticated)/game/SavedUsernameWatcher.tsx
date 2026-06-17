"use client";

import { useGameConnectionRef } from "@/game/hooks/useGameConnection";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useMyUsernameStore from "@/hooks/useMyUsernameStore";
import type { ReportPlayerDetailsEvent } from "@lorahworld/common/player";
import { type ReactNode, useEffect, useEffectEvent } from "react";

export default function SavedUsernameWatcher(): ReactNode {
  const connectionRef = useGameConnectionRef();
  const myUid: string = useActiveUserUid();
  const { setUsername, username: locallySavedUsername } = useMyUsernameStore();

  const updateMySavedUsername = useEffectEvent((updatedUsername: string): void => {
    if (locallySavedUsername !== updatedUsername) {
      setUsername(updatedUsername);
    }
    return;
  })

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }

    let cancel: boolean = false;

    function onPlayerDetailsReportEvent(event: ReportPlayerDetailsEvent) {
      if (cancel) {
        return;
      }
      if (event.uid !== myUid) {
        // details on different user
        return;
      }

      if (typeof event.username === 'string') {
        updateMySavedUsername(event.username)
        return;
      }

      return;
    }

    connectionRef.current.io.on('playerDetails', onPlayerDetailsReportEvent);

    return function unsubscribe(): void {
      cancel = true;
      if (!connectionRef.current) {
        return;
      }
      connectionRef.current.io.off('playerDetails', onPlayerDetailsReportEvent);
      return;
    }
  }, [myUid])

  return null;
}

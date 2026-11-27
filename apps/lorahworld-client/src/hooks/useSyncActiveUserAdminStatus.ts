"use client";

import { useEffect } from "react";
import useGameServerPlayerList from "@/hooks/useGameServerPlayerList";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useActiveUserAdminStore from "@/stores/useActiveUserAdminStore";
import { resolveActiveUserAdmin } from "@/lib/resolveActiveUserAdmin";

/**
 * Keep the active user's admin flag in `useActiveUserAdminStore`, read off
 * the server's player list (kept current by `GameServerPlayerListWatcher`);
 * cleared when the connection (and this hook) goes away.
 */
export default function useSyncActiveUserAdminStatus(): void {
  const isAdmin: boolean | null = resolveActiveUserAdmin(
    useGameServerPlayerList(),
    useActiveUserUid(),
  );

  useEffect((): void => {
    useActiveUserAdminStore.getState().setIsAdmin(isAdmin);
  }, [isAdmin]);

  useEffect(
    () => (): void => {
      useActiveUserAdminStore.getState().setIsAdmin(null);
    },
    [],
  );
}

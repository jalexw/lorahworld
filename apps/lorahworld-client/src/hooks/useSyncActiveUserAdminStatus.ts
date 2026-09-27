"use client";

import { useEffect } from "react";
import useGameServerPlayerList from "@/hooks/useGameServerPlayerList";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useActiveUserAdminStore from "@/stores/useActiveUserAdminStore";
import { resolveActiveUserAdmin } from "@/lib/resolveActiveUserAdmin";

/**
 * Ask the server for its player list once for the connection and keep the
 * active user's admin flag in `useActiveUserAdminStore`; cleared when the
 * connection (and this hook) goes away.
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

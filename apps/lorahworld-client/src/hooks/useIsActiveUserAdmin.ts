"use client";

import useActiveUserAdminStore from "@/stores/useActiveUserAdminStore";

/**
 * Whether the server considers the active user an admin, read from the server
 * player list (every connected user's entry carries `is_admin`) once per
 * connection by `GameServerAdminStatusWatcher`. Null while the list has not
 * arrived yet. Display-only: privileged commands are gated server-side
 * regardless of what this reports.
 */
export default function useIsActiveUserAdmin(): boolean | null {
  return useActiveUserAdminStore((state) => state.isAdmin);
}

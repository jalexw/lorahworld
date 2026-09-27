"use client";

import useSyncActiveUserAdminStatus from "@/hooks/useSyncActiveUserAdminStatus";
import type { ReactNode } from "react";

/**
 * Keeps the active user's admin status in its store for as long as the socket
 * lives, for the dashboard's admin links and the chat's /help.
 */
export default function GameServerAdminStatusWatcher(): ReactNode {
  useSyncActiveUserAdminStatus();
  return null;
}

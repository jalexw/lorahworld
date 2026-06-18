"use client";

import useWatchGameServerSavedUsername from "@/hooks/useWatchGameServerSavedUsername";
import type { ReactNode } from "react";

export default function GameServerSavedUsernameWatcher(): ReactNode {
  useWatchGameServerSavedUsername();
  return null;
}

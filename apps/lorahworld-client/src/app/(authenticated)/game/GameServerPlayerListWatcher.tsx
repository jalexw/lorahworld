"use client";

import useHandleServerPlayerListEvent from "@/game/hooks/useHandleServerPlayerListEvent";
import type { ReactNode } from "react";

/**
 * Subscribes to the server's player list for as long as the socket lives —
 * in the lobby as well as in the game — so the lobby's list, the in-game
 * player list and the admin badge share one copy that stays current.
 */
export default function GameServerPlayerListWatcher(): ReactNode {
  useHandleServerPlayerListEvent();
  return null;
}

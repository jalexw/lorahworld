"use client";

import useHandlePartyEvents from "@/game/hooks/useHandlePartyEvents";
import type { ReactNode } from "react";

/**
 * Subscribes to the local player's party for as long as the socket lives —
 * in the lobby as well as in the game — so an invitation, the party's chat
 * and its members reach the player wherever they are.
 */
export default function GameServerPartyWatcher(): ReactNode {
  useHandlePartyEvents();
  return null;
}

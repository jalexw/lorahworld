"use client";

import useHandleChatMessageEvent from "@/game/hooks/useHandleChatMessageEvent";
import type { ReactNode } from "react";

/**
 * Subscribes to the server's chat broadcasts for as long as the socket lives —
 * in the lobby as well as in the game — so the lobby's chat panel and the
 * in-game overlay share one history.
 */
export default function GameServerChatWatcher(): ReactNode {
  useHandleChatMessageEvent();
  return null;
}

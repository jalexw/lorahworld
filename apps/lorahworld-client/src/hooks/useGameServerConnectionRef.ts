"use client";

import GameServerConnectionContext from "@/contexts/GameServerConnectionContext";
import type GameServerConnection from "@/lib/GameServerConnection"
import { type RefObject, useContext } from "react";

function useGameServerConnectionRef(): RefObject<GameServerConnection | null> {
  const ref = useContext(GameServerConnectionContext)
  if (!ref) {
    throw new Error("Failed to load ref to connection handler! Is this within a GameServerConnectionContext.Provider render tree?");
  }
  return ref;
}

export { useGameServerConnectionRef, useGameServerConnectionRef as default };

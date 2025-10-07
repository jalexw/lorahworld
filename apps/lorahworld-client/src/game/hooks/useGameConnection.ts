"use client";

import GameServerConnectionContext from "@/contexts/GameServerConnectionContext";
import type GameServerConnection from "@/lib/GameServerConnection"
import { RefObject, useContext } from "react";

function useGameConnectionRef(): RefObject<GameServerConnection | null> {
  const ref = useContext(GameServerConnectionContext)
  if (!ref) {
    throw new Error("Failed to load ref to connection handler! Is this within a GameServerConnectionContext.Provider render tree?");
  }
  return ref;
}

function useGameConnection(): GameServerConnection {
  const connectionRef = useGameConnectionRef();
  if (!connectionRef.current) {
    throw new Error("Game connection not found in context!");
  }
  return connectionRef.current;
}

export { useGameConnectionRef, useGameConnection, useGameConnection as default };

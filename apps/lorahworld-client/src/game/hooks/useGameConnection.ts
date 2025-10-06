"use client";

import GameServerConnectionContext from "@/contexts/GameServerConnectionContext";
import GameServerConnection from "@/lib/GameServerConnection"
import { useContext } from "react";
function useGameConnection(): GameServerConnection {
  const connectionRef = useContext(GameServerConnectionContext);
  const connection: GameServerConnection | null | undefined = connectionRef?.current;
  if (!connection) {
    throw new Error("Game connection not found in context!");
  }
  return connection;
}

export { useGameConnection, useGameConnection as default };

import "server-only";

import type { ReactElement } from "react";
import GameLobbyView from "./GameLobbyView";
import { connection } from "next/server";

export default async function GameLobbyPage(): Promise<ReactElement> {
  await connection();
  return (
    <GameLobbyView />
  );
}

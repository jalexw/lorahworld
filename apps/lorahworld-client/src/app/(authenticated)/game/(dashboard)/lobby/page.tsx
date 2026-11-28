import "server-only";

import type { ReactElement } from "react";
import GameLobbyView from "./GameLobbyView";
import renderAtRequestTime from "@/lib/static-export/renderAtRequestTime";

export default async function GameLobbyPage(): Promise<ReactElement> {
  await renderAtRequestTime();
  return (
    <GameLobbyView />
  );
}

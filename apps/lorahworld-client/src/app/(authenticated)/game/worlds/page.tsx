import "server-only";

import type { ReactElement } from "react";
import GameWorldsView from "./GameWorldsView";
import { connection } from "next/server";

export default async function GameWorldsPage(): Promise<ReactElement> {
  await connection();
  return (
    <GameWorldsView />
  );
}

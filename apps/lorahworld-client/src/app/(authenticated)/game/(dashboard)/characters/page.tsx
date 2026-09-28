import "server-only";

import type { ReactElement } from "react";
import { connection } from "next/server";
import GameCharactersView from "./GameCharactersView";

export default async function GameCharactersPage(): Promise<ReactElement> {
  await connection();
  return <GameCharactersView />;
}

import "server-only";

import type { ReactElement } from "react";
import renderAtRequestTime from "@/lib/static-export/renderAtRequestTime";
import GameCharactersView from "./GameCharactersView";

export default async function GameCharactersPage(): Promise<ReactElement> {
  await renderAtRequestTime();
  return <GameCharactersView />;
}

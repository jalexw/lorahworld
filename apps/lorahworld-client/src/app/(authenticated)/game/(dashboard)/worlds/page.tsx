import "server-only";

import type { ReactElement } from "react";
import GameWorldsView from "./GameWorldsView";
import renderAtRequestTime from "@/lib/static-export/renderAtRequestTime";
import { buildCreateWorldOptions } from "./create-world/create-world-options";

export default async function GameWorldsPage(): Promise<ReactElement> {
  await renderAtRequestTime();
  return (
    // The create world dialog's generators and test world templates are read
    // off the registries here, so their code never ships to the browser.
    <GameWorldsView createWorldOptions={buildCreateWorldOptions()} />
  );
}

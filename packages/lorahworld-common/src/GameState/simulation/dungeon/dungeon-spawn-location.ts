// dungeon-spawn-location.ts
//
// Where a player appears in a world they have no spot to resume from: in a
// dungeon, on one of its entry tiles (so arriving — and respawning after a
// death — always puts them in the entry hall, never in a wall); in the
// tutorial, on one of the glade's arrival tiles; anywhere else, the
// world's usual random spawn.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import generateRandomSpawnLocation from "../../generateRandomSpawnLocation";
import { dungeonTileCentre, type DungeonTile } from "@/Dungeons/DungeonLayout";
import { dungeonLayoutForState } from "./advance-dungeon";
import { tutorialLayoutForState } from "../tutorial/advance-tutorial";
import { tutorialCellFloorCentre } from "@/Tutorial/tutorial-layout";

export function generateSpawnLocationForWorld(
  state: Pick<ILorahworldServerGameState, "world" | "dungeon" | "tutorial">,
  roll: () => number = Math.random,
): [number, number, number] {
  const tutorial = tutorialLayoutForState(state);
  if (tutorial && tutorial.entry.length > 0) {
    const cell = tutorial.entry[Math.floor(roll() * tutorial.entry.length)] ?? tutorial.entry[0]!;
    return tutorialCellFloorCentre(cell);
  }
  const layout = dungeonLayoutForState(state);
  if (!layout || layout.entry.length === 0) {
    return generateRandomSpawnLocation();
  }
  const tile: DungeonTile =
    layout.entry[Math.floor(roll() * layout.entry.length)] ?? layout.entry[0]!;
  return dungeonTileCentre(tile);
}

export default generateSpawnLocationForWorld;

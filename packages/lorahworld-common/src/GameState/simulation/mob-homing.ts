// mob-homing.ts
//
// Mobs with a home — a structure's guards, a dungeon's monsters, posted
// where they stand — keep near it while they are after nobody. One that has
// strayed past its leash, or (in a dungeon that keeps its monsters in, like
// a castle behind its walls) out of the area it keeps to, turns for home;
// and a wandering one never steps out of that area. In a dungeon the way
// home goes round the walls — out of the moat's shore, over the drawbridge,
// in through the gate — by the layout's navigation field; anywhere else (or
// where no way is found) it is a straight line.

import type { ServerMobState } from "@/Combat/ServerMobState";
import {
  dungeonHomeField,
  nextStepHome,
} from "@/Dungeons/dungeon-navigation";
import {
  dungeonTileCentre,
  isTileInDungeonArea,
  worldCellToDungeonTile,
  type DungeonTile,
  type IDungeonLayout,
} from "@/Dungeons/DungeonLayout";
import { STRUCTURE_GUARD_LEASH_RADIUS } from "@/Structures/structure-constants";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { dungeonLayoutForState } from "./dungeon/advance-dungeon";
import { horizontalDistance, yawTowards } from "./mob-movement";

type TPosition = readonly [number, number, number];

/** How far ahead a wandering mob looks before stepping out of its area. */
const AREA_LOOKAHEAD = 1 as const satisfies number;

function tileAt(position: TPosition): DungeonTile {
  return worldCellToDungeonTile(Math.floor(position[0]), Math.floor(position[2]));
}

/** Whether a position lies outside the area its dungeon's monsters keep to. */
function isOutsideMonsterArea(layout: IDungeonLayout | null, position: TPosition): boolean {
  if (!layout?.monster_area) {
    return false;
  }
  const [col, row] = tileAt(position);
  return !isTileInDungeonArea(layout.monster_area, col, row);
}

/** Whether a mob after nobody must head home rather than wander. */
export function mustHeadHome(state: ILorahworldServerGameState, mob: ServerMobState): boolean {
  if (!mob.home_position) {
    return false;
  }
  return (
    horizontalDistance(mob.position, mob.home_position) > STRUCTURE_GUARD_LEASH_RADIUS ||
    isOutsideMonsterArea(dungeonLayoutForState(state), mob.position)
  );
}

/** Whether wandering along `yaw` would take a mob out of the area its dungeon keeps it to. */
export function wouldWanderOut(state: ILorahworldServerGameState, mob: ServerMobState, yaw: number): boolean {
  if (!mob.home_position) {
    return false;
  }
  const layout = dungeonLayoutForState(state);
  const ahead: TPosition = [
    mob.position[0] + Math.sin(yaw) * AREA_LOOKAHEAD,
    mob.position[1],
    mob.position[2] + Math.cos(yaw) * AREA_LOOKAHEAD,
  ];
  return !isOutsideMonsterArea(layout, mob.position) && isOutsideMonsterArea(layout, ahead);
}

/** The heading that takes a mob home: by the dungeon's ways round its walls, else straight. */
export function homeHeading(state: ILorahworldServerGameState, mob: ServerMobState): number {
  const home: TPosition = mob.home_position ?? mob.position;
  const layout = dungeonLayoutForState(state);
  if (layout) {
    const next: DungeonTile | null = nextStepHome(layout, dungeonHomeField(layout, tileAt(home)), tileAt(mob.position));
    if (next) {
      return yawTowards(mob.position, dungeonTileCentre(next));
    }
  }
  return yawTowards(mob.position, home);
}

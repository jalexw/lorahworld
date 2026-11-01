// tutorial-layout.ts
//
// What the simulation needs to know of the vale (see `valley/valley-plan.ts`):
// the cells new characters arrive on, the rift's arch (its anchor and the
// way it spans), the training dummies' posts and the areas `reach` steps
// send players to.

import type { BlockCellPosition } from "@/Blocks/Block";
import type { MobTypeId } from "@/Combat/MobType";
import type { IDungeonGatePlan } from "@/Dungeons/dungeon-gate";
import { tutorialAreaIds, type TutorialAreaId } from "./tutorial-areas";
import {
  VALLEY_AREAS,
  VALLEY_DUMMY_POSTS,
  VALLEY_ENTRY_CELLS,
  VALLEY_RIFT_ANCHOR,
  type IValleyRect,
} from "./valley/valley-plan";

/** A training dummy's post: its id (the index), its mob and the cell it stands in. */
export interface ITutorialDummyPost {
  readonly spawn_id: number;
  readonly mob_type_id: MobTypeId;
  readonly cell: BlockCellPosition;
}

export interface ITutorialLayout {
  /** The cells new characters arrive (and respawn) in. */
  readonly entry: readonly BlockCellPosition[];
  /** The rift's arch, as the dungeons' rift arches are planned. */
  readonly rift: IDungeonGatePlan;
  readonly dummies: readonly ITutorialDummyPost[];
  /** Where each area lies (block columns, inclusive). */
  readonly areas: Readonly<Record<TutorialAreaId, IValleyRect>>;
}

let layout: ITutorialLayout | null = null;

/** The tutorial vale's layout. */
export function getTutorialLayout(): ITutorialLayout {
  return (layout ??= {
    entry: VALLEY_ENTRY_CELLS,
    rift: { anchor: VALLEY_RIFT_ANCHOR, axis: "z" },
    dummies: VALLEY_DUMMY_POSTS.map((cell, spawn_id): ITutorialDummyPost => ({
      spawn_id,
      mob_type_id: "training_dummy",
      cell,
    })),
    areas: VALLEY_AREAS,
  });
}

/** The area a block column lies in, if any (the first that holds it). */
export function tutorialAreaAt(
  tutorial: Pick<ITutorialLayout, "areas">,
  cell_x: number,
  cell_z: number,
): TutorialAreaId | null {
  for (const area_id of tutorialAreaIds) {
    const area = tutorial.areas[area_id];
    if (cell_x >= area.min_x && cell_x <= area.max_x && cell_z >= area.min_z && cell_z <= area.max_z) {
      return area_id;
    }
  }
  return null;
}

/** The world position of a cell's middle, on its floor (where a body stands in it). */
export function tutorialCellFloorCentre(cell: BlockCellPosition): [number, number, number] {
  return [cell[0] + 0.5, cell[1], cell[2] + 0.5];
}

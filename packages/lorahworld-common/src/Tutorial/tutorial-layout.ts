// tutorial-layout.ts
//
// What the simulation needs to know of the vale (see `valley/valley-plan.ts`):
// the cells new characters arrive on, the rift's arch (its anchor and the
// way it spans), the training dummies' posts, the areas `reach` steps
// send players to and the vale's people, standing on the ground.

import type { BlockCellPosition } from "@/Blocks/Block";
import type { MobTypeId } from "@/Combat/MobType";
import type { IDungeonGatePlan } from "@/Dungeons/dungeon-gate";
import type { NpcTypeId } from "@/Npcs/NpcTypeId";
import type { ServerNpcState } from "@/Npcs/ServerNpcState";
import { tutorialAreaIds, type TutorialAreaId } from "./tutorial-areas";
import {
  VALLEY_AREAS,
  VALLEY_DUMMY_POSTS,
  VALLEY_ENTRY_CELLS,
  VALLEY_NPC_POSTS,
  VALLEY_RIFT_ANCHOR,
  type IValleyNpcPost,
  type IValleyRect,
} from "./valley/valley-plan";
import { valleyGroundHeight } from "./valley/valley-ground";

/** A training dummy's post: its id (the index), its mob and the cell it stands in. */
export interface ITutorialDummyPost {
  readonly spawn_id: number;
  readonly mob_type_id: MobTypeId;
  readonly cell: BlockCellPosition;
}

/** One of the vale's people: where they stand (on the ground) and face. */
export interface ITutorialNpcPost {
  /** Their id in the world: the vale has one of each, so their type's. */
  readonly npc_id: string;
  readonly npc_type_id: NpcTypeId;
  /** Their feet. */
  readonly position: readonly [number, number, number];
  readonly facing_yaw: number;
}

export interface ITutorialLayout {
  /** The cells new characters arrive (and respawn) in. */
  readonly entry: readonly BlockCellPosition[];
  /** The rift's arch, as the dungeons' rift arches are planned. */
  readonly rift: IDungeonGatePlan;
  readonly dummies: readonly ITutorialDummyPost[];
  /** Where each area lies (block columns, inclusive). */
  readonly areas: Readonly<Record<TutorialAreaId, IValleyRect>>;
  readonly npcs: readonly ITutorialNpcPost[];
}

function npcPost(post: IValleyNpcPost): ITutorialNpcPost {
  const x: number = post.cell[0] + 0.5;
  const z: number = post.cell[2] + 0.5;
  return {
    npc_id: post.npc_type_id,
    npc_type_id: post.npc_type_id,
    position: [x, valleyGroundHeight(x, z), z],
    // Forward is (sin(yaw), 0, cos(yaw))
    facing_yaw: Math.atan2(post.faces[0] + 0.5 - x, post.faces[1] + 0.5 - z),
  };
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
    npcs: VALLEY_NPC_POSTS.map(npcPost),
  });
}

/** The vale's people as a tutorial world's game state holds them (`state.npcs`). */
export function tutorialNpcStates(
  tutorial: Pick<ITutorialLayout, "npcs"> = getTutorialLayout(),
): Record<string, ServerNpcState> {
  return Object.fromEntries(
    tutorial.npcs.map((post): [string, ServerNpcState] => [
      post.npc_id,
      {
        npc_id: post.npc_id,
        npc_type_id: post.npc_type_id,
        position: [post.position[0], post.position[1], post.position[2]],
        facing_yaw: post.facing_yaw,
      },
    ]),
  );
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

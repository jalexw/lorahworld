// valley-npcs.ts
//
// Where the vale's people stand (see `valley-plan.ts`, which re-exports
// this): each NPC's cell and the point they face — Wren beside the road
// at the arrival meadow, looking at the cells new characters wake on; Pip
// between the pond and the road; Elder Maren by the fountain's west side,
// facing the road into the square; Old Tobin before the apiary; Captain
// Brannoc on the terrace by the armoury's door, facing the steps up; and
// Ilsa the seer beside the road at the valley's end, looking up it from
// before the rift. None stands on the road, a pad's building or a block;
// they stand on the ground at their cell's middle (the layout works out
// how high that is).

import type { BlockCellPosition } from "@/Blocks/Block";
import type { NpcTypeId } from "@/Npcs/NpcTypeId";

/** An NPC of the vale, as placed. */
export interface IValleyNpcPost {
  /** Their id in the world (the vale has one of each). */
  readonly npc_type_id: NpcTypeId;
  /** The cell they stand in (x, the level of the ground under them, z). */
  readonly cell: BlockCellPosition;
  /** The column they face (x, z). */
  readonly faces: readonly [x: number, z: number];
}

export const VALLEY_NPC_POSTS: readonly IValleyNpcPost[] = [
  { npc_type_id: "wren", cell: [28, 0, 33], faces: [24, 30] },
  { npc_type_id: "pip", cell: [36, 0, 27], faces: [34, 31] },
  { npc_type_id: "elder_maren", cell: [56, 0, 36], faces: [48, 33] },
  { npc_type_id: "beekeeper_tobin", cell: [59, 0, 25], faces: [60, 32] },
  { npc_type_id: "captain_brannoc", cell: [94, 2, 35], faces: [85, 36] },
  { npc_type_id: "seer_ilsa", cell: [120, 0, 27], faces: [113, 31] },
];

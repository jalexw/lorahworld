// gardens.ts
//
// What grows about a village's homes: flower beds along the front either
// side of the door and pots beside it, roses up a bare wall, and out behind
// — wherever there is open ground against the back of the house — a patch
// of crops, a kind to a row, or a small tree or two. In the core, where the
// houses stand on the street, pots alone. How much of it there is, and what,
// is the village's flora's.

import { getBlockTypeDefinition, type BlockType } from "@/Blocks/BlockType";
import { integerInRange } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { TVillageZone } from "../../VillageSpec";
import type { IVillageDecorContext, IVillageDecorPass } from "../VillageDecor";
import { isPlainWall, villageLotFrame, type IVillageLotFrame } from "./lot-frame";
import { smallTree } from "./small-tree";
import { isVillageHome } from "./yard-kinds";

interface IGardenChances {
  readonly pots: number;
  readonly bed: number;
  readonly trellis: number;
  readonly patch: number;
  readonly tree: number;
}

const CHANCES: Record<TVillageZone, IGardenChances> = {
  core: { pots: 0.5, bed: 0, trellis: 0.1, patch: 0, tree: 0 },
  inner: { pots: 0.5, bed: 0.5, trellis: 0.3, patch: 0.45, tree: 0.2 },
  outer: { pots: 0.35, bed: 0.6, trellis: 0.35, patch: 0.5, tree: 0.55 },
};

/** How likely each cell of a bed has a bloom in it. */
const BLOOM_CHANCE = 0.8 as const satisfies number;
/** The size of a patch of crops: along the house, and rows back from it. */
const PATCH_WIDTH = [3, 5] as const satisfies readonly [number, number];
const PATCH_ROWS = [2, 3] as const satisfies readonly [number, number];
/** A tree's trunk stands this many cells out from any house, a cell between its crown and the walls. */
const TREE_CLEARANCE = 3 as const satisfies number;
/** How far behind a house its garden reaches. */
const GARDEN_REACH = 7 as const satisfies number;

function pick<T>(entries: readonly T[], roll: number): T {
  return entries[Math.floor(roll * entries.length)]!;
}

/** Whether a garden may use a cell: a yard's own ground, not the square's edge. */
function isGarden({ usageAt, isFree }: IVillageDecorContext, [x, z]: readonly [number, number]): boolean {
  const use = usageAt(x, z);
  return (use === "unbuilt" || use === "pad") && isFree(x, z);
}

/** Pots either side of the doorstep, against the front. */
function setPots(context: IVillageDecorContext, { cell }: IVillageLotFrame): void {
  for (const along of [-1, 1]) {
    const [x, z] = cell(along, 1);
    if (!context.isNearVillager(x, z)) {
      context.put({ block_type: "FLOWER_POT", x, z, dy: 0 });
    }
  }
}

/** A bed along the front, two of the village's flowers turn about. */
function plantBed(context: IVillageDecorContext, { from, to, cell }: IVillageLotFrame): void {
  const { random, plan, put, isNearVillager } = context;
  const flowers = plan.style.palette.flowers;
  const first = Math.floor(random() * flowers.length);
  for (let along = from; along <= to; along++) {
    const at = cell(along, 1);
    if (Math.abs(along) > 1 && random() < BLOOM_CHANCE && isGarden(context, at) && !isNearVillager(...at)) {
      put({ block_type: flowers[(first + (Math.abs(along) % 2)) % flowers.length]!, x: at[0], z: at[1], dy: 0 });
    }
  }
}

/** Roses, or whatever climbs here, up a plain stretch of a side or the back of the house, two high. */
function raiseTrellis(context: IVillageDecorContext, frame: IVillageLotFrame, climber: BlockType): void {
  const { random, putAll, isBeforeDoor, isNearVillager } = context;
  const { from, to, depth, cell, facingAlong, facingOut } = frame;
  const spots = [
    ...Array.from({ length: depth }, (_, i) => -i).flatMap((out) => [
      { along: from - 1, out, wall: [from, out] as const, facing: facingAlong(-1) },
      { along: to + 1, out, wall: [to, out] as const, facing: facingAlong(1) },
    ]),
    ...Array.from({ length: to - from + 1 }, (_, i) => from + i).map((along) => ({
      along,
      out: -depth,
      wall: [along, 1 - depth] as const,
      facing: facingOut(-1),
    })),
  ].filter(({ along, out, wall }) => {
    const at = cell(along, out);
    return isPlainWall(frame, ...wall) && isGarden(context, at) && !isBeforeDoor(...at) && !isNearVillager(...at);
  });
  if (spots.length > 0) {
    const { along, out, facing } = pick(spots, random());
    const [x, z] = cell(along, out);
    putAll([0, 1].map((dy) => ({ block_type: climber, x, z, dy, facing })));
  }
}

/** How many rows behind the house are open all the way across it. */
function openRowsBehind(context: IVillageDecorContext, { from, to, depth, cell }: IVillageLotFrame): number {
  let rows = 0;
  while (
    rows < GARDEN_REACH &&
    Array.from({ length: to - from + 1 }, (_, i) => cell(from + i, -depth - rows)).every((at) => isGarden(context, at))
  ) {
    rows++;
  }
  return rows;
}

/** A patch of crops against the back of the house, from one end of it: its first row on the house's own level ground. */
function plantPatch(context: IVillageDecorContext, frame: IVillageLotFrame, open_rows: number, side: -1 | 1): void {
  const { random, plan, put, isBeforeDoor } = context;
  const { from, to, depth, cell } = frame;
  const width = Math.min(integerInRange(PATCH_WIDTH, random()), to - from + 1);
  const rows = Math.min(integerInRange(PATCH_ROWS, random()), open_rows);
  const crops: readonly BlockType[] = plan.style.palette.yards.crops;
  const first = Math.floor(random() * crops.length);
  for (let i = 0; i < rows; i++) {
    const block_type = crops[(first + i) % crops.length]!;
    const stages = getBlockTypeDefinition(block_type).growth_stages;
    for (let j = 0; j < width; j++) {
      const [x, z] = cell(side < 0 ? from + j : to - j, -depth - i);
      const growth_stage = stages === undefined ? undefined : Math.floor(random() * stages);
      if (!isBeforeDoor(x, z, 1)) {
        put({ block_type, x, z, dy: 0, growth_stage });
      }
    }
  }
}

/** A small tree on one side of the back yard, clear of the house. */
function plantTree(context: IVillageDecorContext, frame: IVillageLotFrame, open_rows: number, side: -1 | 1): void {
  const { random, plan, putAll, buildingAt, isBeforeDoor } = context;
  const { from, to, depth, cell } = frame;
  const { trees } = plan.style.palette.yards;
  if (open_rows < TREE_CLEARANCE || trees.length === 0) {
    return;
  }
  const out = -depth + 1 - integerInRange([TREE_CLEARANCE, open_rows], random());
  const [x, z] = cell(side < 0 ? from + 1 : to - 1, out);
  const around = Array.from({ length: TREE_CLEARANCE * 2 - 1 }, (_, i) => i + 1 - TREE_CLEARANCE);
  if (!isBeforeDoor(x, z) && around.every((dx) => around.every((dz) => !buildingAt(x + dx, z + dz)))) {
    putAll(smallTree(x, z, pick(trees, random())));
  }
}

export const YARD_GARDENS_PASS: IVillageDecorPass = {
  pass_id: "yard_gardens",
  run(context) {
    const { plan, random } = context;
    for (const lot of plan.buildings) {
      if (!isVillageHome(lot)) {
        continue;
      }
      const frame = villageLotFrame(lot);
      const chances = CHANCES[lot.zone];
      const { gardens, climber } = plan.flora.grounds;
      if (random() < chances.pots) {
        setPots(context, frame);
      }
      if (random() < chances.bed * gardens) {
        plantBed(context, frame);
      }
      const open_rows = openRowsBehind(context, frame);
      const side = random() < 0.5 ? -1 : 1;
      if (random() < chances.tree * gardens) {
        plantTree(context, frame, open_rows, side);
      }
      if (random() < chances.patch * gardens && open_rows > 1) {
        plantPatch(context, frame, open_rows, side < 0 ? 1 : -1);
      }
      if (random() < chances.trellis && climber) {
        raiseTrellis(context, frame, climber);
      }
    }
  },
};

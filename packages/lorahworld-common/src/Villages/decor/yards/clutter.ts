// clutter.ts
//
// Setting what stands about by each kind of building (`clutter-kits.ts`)
// against its walls: a plain stretch of wall first, then wherever there is
// room along the side — never before a door, beside a villager, or on
// anything but the building's own level ground.

import type { TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { BlockFacing } from "@/Blocks/block-facing";
import type { TVillageCell } from "../../VillageLayout";
import type { IVillageDecorBlock, IVillageDecorContext, IVillageDecorPass } from "../VillageDecor";
import {
  CLUTTER_KITS,
  CLUTTER_PIECES,
  type IClutterKit,
  type IClutterPiece,
  type TClutterSide,
} from "./clutter-kits";
import { isPlainWall, villageLotFrame, type IVillageLotFrame } from "./lot-frame";

/** A stretch of level ground along one side of a building. */
interface IWallStretch {
  readonly length: number;
  cell(at: number): TVillageCell;
  isPlain(at: number): boolean;
  readonly out: BlockFacing;
  readonly next: BlockFacing;
  readonly previous: BlockFacing;
}

function wallStretches(frame: IVillageLotFrame, side: TClutterSide): IWallStretch[] {
  const { from, to, depth, cell, facingAlong, facingOut } = frame;
  if (side === "sides") {
    return ([-1, 1] as const).map((step) => {
      const wall = step < 0 ? from : to;
      return {
        length: depth,
        cell: (at) => cell(wall + step, -at),
        isPlain: (at) => isPlainWall(frame, wall, -at),
        out: facingAlong(step),
        next: facingOut(-1),
        previous: facingOut(1),
      };
    });
  }
  const step = side === "front" ? 1 : -1;
  const wall = side === "front" ? 0 : 1 - depth;
  return [
    {
      length: to - from + 1,
      cell: (at) => cell(from + at, wall + step),
      isPlain: (at) => isPlainWall(frame, from + at, wall),
      out: facingOut(step),
      next: facingAlong(1),
      previous: facingAlong(-1),
    },
  ];
}

function pieceBlocks(piece: IClutterPiece, stretch: IWallStretch, start: number): IVillageDecorBlock[] {
  const [rest_x, rest_z] = stretch.cell(start);
  return piece.blocks.map(({ block_type, at, dy = 0, faces }) => {
    const [x, z] = stretch.cell(start + at);
    return { block_type, x, z, dy, facing: faces && stretch[faces], rest_x, rest_z };
  });
}

/** The entries in an order of their own. */
function shuffled<T>(entries: readonly T[], random: TSeededRandom): T[] {
  return entries
    .map((entry) => ({ entry, roll: random() }))
    .sort((a, b) => a.roll - b.roll)
    .map(({ entry }) => entry);
}

function setKit(context: IVillageDecorContext, frame: IVillageLotFrame, kit: IClutterKit): void {
  const { random, putAll, usageAt, isBeforeDoor, isNearVillager } = context;
  const piece: IClutterPiece = CLUTTER_PIECES[kit.pieces[Math.floor(random() * kit.pieces.length)]!];
  const span = Math.max(...piece.blocks.map(({ at }) => at)) + 1;
  const places = shuffled(
    kit.sides.flatMap((side) => wallStretches(frame, side)).flatMap((stretch) =>
      Array.from({ length: Math.max(0, stretch.length - span + 1) }, (_, start) => ({
        stretch,
        start,
        plain: piece.blocks.every(({ at }) => stretch.isPlain(start + at)),
      })),
    ),
    random,
  ).sort((a, b) => Number(b.plain) - Number(a.plain));
  for (const { stretch, start } of places) {
    const blocks = pieceBlocks(piece, stretch, start);
    const clear = blocks.every(({ x, z }) => usageAt(x, z) === "pad" && !isBeforeDoor(x, z) && !isNearVillager(x, z));
    if (clear && putAll(blocks)) {
      return;
    }
  }
}

export const YARD_CLUTTER_PASS: IVillageDecorPass = {
  pass_id: "yard_clutter",
  run(context) {
    const { plan, random } = context;
    for (const lot of [...plan.buildings, ...plan.plots]) {
      for (const kit of CLUTTER_KITS[lot.prefab_id] ?? []) {
        if (random() < kit.chance) {
          setKit(context, villageLotFrame(lot), kit);
        }
      }
    }
  },
};

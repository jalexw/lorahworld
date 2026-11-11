// castle-gateways.ts
//
// What spans an abandoned castle's two doorways. Over the gate, a lintel
// from the top of the opening up to the wall walk, so the walk crosses it,
// its lowest course chiseled stone, with the parapet along its outer edge;
// hanging under it a course in from the outside, the iron portcullis,
// raised and rusted fast — its spikes over the heads of whoever comes in.
// Over the keep's door, a lintel up to the lower of the walls either side,
// its lowest course the keep's chiseled band. Both openings stay
// `gate_height` courses high.

import type { BlockType } from "@/Blocks/BlockType";
import { rectTiles, type ITileRect } from "@/Dungeons/castle/castle-geometry";
import { CASTLE_GATE_WIDTH, CASTLE_WALL_THICKNESS } from "@/Dungeons/castle/castle-plan";
import { castleGateRect } from "@/Dungeons/castle/castle-walls";
import { castleMasonryAt } from "./castle-masonry";
import { castleEdgeDistance } from "./castle-zones";
import { buildParapet } from "./castle-walls";
import type { ICastleBuild } from "./CastleBuild";

/** How far in from the outer face of the gate the portcullis hangs (in rows). */
export const CASTLE_PORTCULLIS_EDGE_DISTANCE = 1 as const satisfies number;

/** A lintel course: the lowest one chiseled, the rest weathered masonry. */
function lintelBlock(build: ICastleBuild, col: number, row: number, course: number): BlockType {
  return course === build.spec.gate_height + 1
    ? "CHISELED_STONE_BRICKS"
    : castleMasonryAt(build.site.seed, col, row, course);
}

/** The gate's lintel, carrying the walk (and its parapet) across the gate. */
function buildGateLintel(build: ICastleBuild): void {
  const { plan } = build.layout;
  const { floor_y } = build.site;
  const { wall_height, gate_height } = build.spec;
  for (const [col, row] of rectTiles(castleGateRect(plan))) {
    for (let course = gate_height + 1; course <= wall_height; course++) {
      build.emit({ col, row, y: floor_y + course, block_type: lintelBlock(build, col, row, course) });
    }
    if (castleEdgeDistance(plan, col, row) === 0) {
      buildParapet(build, col, row);
    }
  }
}

/** The portcullis, hung in the top course of the gate's opening a row in from its outer face. */
function hangPortcullis(build: ICastleBuild): void {
  const { plan } = build.layout;
  const gate: ITileRect = castleGateRect(plan);
  const row: number = gate.row + gate.depth - 1 - CASTLE_PORTCULLIS_EDGE_DISTANCE;
  for (let col = gate.col; col < gate.col + gate.width; col++) {
    build.emit({
      col,
      row,
      y: build.site.floor_y + build.spec.gate_height,
      block_type: "IRON_PORTCULLIS",
      facing: "south",
    });
  }
}

/** The topmost cell y of the wall standing on a tile (the floor's, if nothing stands there). */
function wallTopY(build: ICastleBuild, col: number, row: number): number {
  let y: number = build.site.floor_y;
  while (build.blockAt(col, row, y + 1) !== undefined) {
    y++;
  }
  return y;
}

/** The keep's door: the gap through its south wall, the gate's width. */
export function castleKeepDoorRect(build: Pick<ICastleBuild, "layout">): ITileRect {
  const { plan } = build.layout;
  const T: number = CASTLE_WALL_THICKNESS;
  return {
    col: plan.gate_col - Math.floor(CASTLE_GATE_WIDTH / 2),
    row: plan.keep.row + plan.keep.depth - T,
    width: CASTLE_GATE_WIDTH,
    depth: T,
  };
}

/** The lintel over the keep's door, up to the lower of the walls either side of it. */
function buildKeepDoorLintel(build: ICastleBuild): void {
  const door: ITileRect = castleKeepDoorRect(build);
  const { floor_y } = build.site;
  for (let row = door.row; row < door.row + door.depth; row++) {
    const top: number = Math.min(
      wallTopY(build, door.col - 1, row),
      wallTopY(build, door.col + door.width, row),
    );
    for (let col = door.col; col < door.col + door.width; col++) {
      for (let course = build.spec.gate_height + 1; floor_y + course <= top; course++) {
        build.emit({ col, row, y: floor_y + course, block_type: lintelBlock(build, col, row, course) });
      }
    }
  }
}

export function buildCastleGateways(build: ICastleBuild): void {
  buildGateLintel(build);
  hangPortcullis(build);
  buildKeepDoorLintel(build);
}

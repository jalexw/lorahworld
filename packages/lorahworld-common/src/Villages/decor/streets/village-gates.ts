// village-gates.ts
//
// Where a main road leaves the village: a pair of posts with lanterns
// either side of its end — in a town, stone pillars hung with banners — and
// a broken line of hedge, fence or low wall running out from each, enough
// to say where the village stops without walling it in. In a town the
// mouths of a lane or two are spanned by a lantern arch as well.

import { integerInRange } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageRoad } from "../../VillageLayout";
import { villageStreetRun } from "../../village-streets";
import type { IVillageDecorBlock, IVillageDecorContext, IVillageDecorPass } from "../VillageDecor";
import { villageLotGround } from "../village-lot-ground";
import { archLaneMouths } from "./lane-arches";
import type { IVillageGateSpec } from "./VillageStreetscape";

export const VILLAGE_GATES_PASS_ID = "village_gates" as const satisfies string;

/** How far along the road from its end a post may stand, past it or short of it: the first of these with room. */
const GATE_SHIFTS = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7] as const satisfies readonly number[];
/** The chance each cell of the line of hedge or wall is missing. */
const BOUNDARY_GAP_CHANCE = 0.22 as const satisfies number;

function raiseGate(context: IVillageDecorContext, road: IVillageRoad, gate: IVillageGateSpec): void {
  const { plan, random, isFree, isBeforeDoor, isNearVillager, putAll, put, usageAt } = context;
  const { gate_post, boundary } = plan.style.palette.streets;
  const lots = villageLotGround(plan);
  const { axis, step, end, low, high } = villageStreetRun(road);
  const cell = (along: number, across: number): [number, number] => (axis === "x" ? [along, across] : [across, along]);
  const isOpen = ([x, z]: readonly [number, number]): boolean =>
    isFree(x, z) && !lots.isLot(x, z) && !isBeforeDoor(x, z, 1) && !isNearVillager(x, z);
  const post = ([x, z]: readonly [number, number]): IVillageDecorBlock[] => [
    ...Array.from({ length: gate.height }, (_, dy) => ({
      block_type: (dy === gate.height - 1 ? gate.cap : undefined) ?? gate.post ?? gate_post,
      x,
      z,
      dy,
    })),
    { block_type: "LANTERN", x, z, dy: gate.height },
  ];
  /** The banner on a post's outer side, and the broken line running out from it. */
  const dress = (along: number, edge: number, out: number): void => {
    const [bx, bz] = cell(along + step, edge);
    if (gate.banner && isOpen([bx, bz])) {
      const [rest_x, rest_z] = cell(along, edge);
      put({ block_type: gate.banner, x: bx, z: bz, dy: gate.height - 2, facing: road.direction, rest_x, rest_z });
    }
    const length = integerInRange(gate.boundary, random());
    for (let i = 1; i <= length; i++) {
      const [x, z] = cell(along, edge + out * i);
      if (!isOpen([x, z])) {
        return;
      }
      // Never up against a footpath: whoever takes it keeps an arm's room
      const beside_path = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([dx, dz]) => usageAt(x + dx, z + dz) === "path");
      if (!beside_path && random() >= BOUNDARY_GAP_CHANCE) {
        put({ block_type: boundary, x, z, dy: 0 });
      }
    }
  };
  const sides = [[low - 1, -1], [high + 1, 1]] as const;
  const alongs = GATE_SHIFTS.map((shift) => end + step * shift);
  const facing_pair = alongs.find((along) => sides.every(([edge]) => isOpen(cell(along, edge))));
  for (const [edge, out] of sides) {
    // Opposite one another where the lots leave room for it; else each by itself, or not at all
    const along = facing_pair ?? alongs.find((at) => isOpen(cell(at, edge)));
    if (along !== undefined && putAll(post(cell(along, edge)))) {
      dress(along, edge, out);
    }
  }
}

export const VILLAGE_GATES_PASS: IVillageDecorPass = {
  pass_id: VILLAGE_GATES_PASS_ID,
  hangs_over: true,
  run(context) {
    const { spec, plan } = context;
    if (!spec.streetscape) {
      return;
    }
    for (const road of plan.roads) {
      if (road.kind === "main") {
        raiseGate(context, road, spec.streetscape.gate);
      }
    }
    archLaneMouths(context, spec.streetscape.lane_arches);
  },
};

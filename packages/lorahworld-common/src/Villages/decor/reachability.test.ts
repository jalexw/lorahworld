import { describe, expect, setDefaultTimeout, test } from "bun:test";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { VILLAGE_TEST_TIMEOUT_MS, villageBiomeTestLayouts, villageTestLayouts } from "@/tests/village-test-layouts";
import type { IVillageLayout, TVillageCell } from "../VillageLayout";
import { villageBuildingRect, villageDoorstep } from "../village-building";
import { villageCellKey, type TVillageCellKey } from "../village-cells";
import { growRect, rectContainsCell, type IVillageRect } from "../village-rect";
import { VILLAGE_DECOR_PASSES } from "./registry";

/** Decor below this many cells up is in a body's way. */
const BODY_CELLS = 2;

function rectCells(rect: IVillageRect): TVillageCell[] {
  const cells: TVillageCell[] = [];
  for (let z = rect.min_z; z <= rect.max_z; z++) {
    for (let x = rect.min_x; x <= rect.max_x; x++) {
      cells.push([x, z]);
    }
  }
  return cells;
}

/** Every cell walked to from a village's square: not through a building, nor through anything solid its decor stood there. */
function walkedFromSquare(layout: IVillageLayout): Set<TVillageCellKey> {
  const blocked = new Set<TVillageCellKey>();
  for (const building of [layout.centrepiece, ...layout.stalls, ...layout.buildings, ...layout.plots]) {
    rectCells(villageBuildingRect(building)).forEach(([x, z]) => blocked.add(villageCellKey(x, z)));
  }
  for (const { block_type, x, z, dy } of layout.decor) {
    if (dy < BODY_CELLS && getBlockTypeDefinition(block_type).solid) {
      blocked.add(villageCellKey(x, z));
    }
  }
  // The ground just round a village is walked too
  const ground = growRect(layout.bounds, 1);
  const start = rectCells(layout.square).find(([x, z]) => !blocked.has(villageCellKey(x, z)))!;
  const walked = new Set<TVillageCellKey>([villageCellKey(...start)]);
  const queue: TVillageCell[] = [start];
  for (let i = 0; i < queue.length; i++) {
    const [x, z] = queue[i]!;
    for (const [nx, nz] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]] as const) {
      const key = villageCellKey(nx, nz);
      if (!blocked.has(key) && !walked.has(key) && rectContainsCell(ground, nx, nz)) {
        walked.add(key);
        queue.push([nx, nz]);
      }
    }
  }
  return walked;
}

// Every test here walks a hundred and twenty villages and towns
setDefaultTimeout(VILLAGE_TEST_TIMEOUT_MS);

describe("a decorated village", () => {
  test("can be walked from its square to every door, along every way and up to every villager", () => {
    expect(VILLAGE_DECOR_PASSES.length).toBeGreaterThan(0);
    for (const { definition, layout, seed, max_extent, site } of [...villageTestLayouts(), ...villageBiomeTestLayouts()]) {
      const walked = walkedFromSquare(layout);
      const wanted: [string, TVillageCell][] = [
        ...[...layout.buildings, ...layout.plots].flatMap((lot): [string, TVillageCell][] => {
          const { x, z } = villageDoorstep(lot);
          return [
            [`door of the ${lot.prefab_id}`, [x, z]],
            ...lot.path.map((cell): [string, TVillageCell] => [`path to the ${lot.prefab_id}`, cell]),
          ];
        }),
        ...layout.roads.flatMap(({ kind, rect }) => rectCells(rect).map((cell): [string, TVillageCell] => [kind, cell])),
        ...layout.trails.flatMap(({ cells, patches }) =>
          [...cells, ...patches].map((cell): [string, TVillageCell] => ["trail", cell]),
        ),
        ...layout.residents.map(({ npc_type_id, x, z }): [string, TVillageCell] => [npc_type_id, [x, z]]),
      ];
      const cut_off = wanted
        .filter(([, [x, z]]) => !walked.has(villageCellKey(x, z)))
        .map(([what, [x, z]]) => `${definition.structure_id} ${seed}@${max_extent ?? "full"} ${site.biome ?? ""}: ${what} at ${x},${z}`);
      expect(cut_off).toEqual([]);
    }
  });
});

// castle-ground.ts
//
// What a castle's floor is: the cavern's earthen banks, the moat sunk
// `moat_depth` levels below them and filled with water, the courtyards
// strewn with gravel and the keep paved in stone — as ground patches over
// the map, later ones over earlier (walls keep the floor's level whatever
// lies under them).

import type { IDungeonGroundPatch } from "../dungeon-layout-features";
import type { ICastleDungeonLayoutSpec } from "./CastleLayoutSpec";
import type { ICastlePlan } from "./castle-plan";

export function planCastleGround(
  plan: ICastlePlan,
  spec: Pick<ICastleDungeonLayoutSpec, "moat_depth">,
): IDungeonGroundPatch[] {
  const { castle, moat } = plan;
  const water = { level: -spec.moat_depth, terrain_type: "OCEAN" } as const;
  return [
    { col: 1, row: 1, width: plan.width - 2, depth: plan.depth - 2, level: 0, terrain_type: "DIRT" },
    { col: moat.col, row: moat.row, width: moat.width, depth: plan.moat_width, ...water },
    {
      col: moat.col,
      row: castle.row + castle.depth,
      width: moat.width,
      depth: plan.moat_width,
      ...water,
    },
    { col: moat.col, row: castle.row, width: plan.moat_width, depth: castle.depth, ...water },
    {
      col: castle.col + castle.width,
      row: castle.row,
      width: plan.moat_width,
      depth: castle.depth,
      ...water,
    },
    { ...castle, level: 0, terrain_type: "GRAVEL" },
    { ...plan.keep, level: 0, terrain_type: "STONE" },
  ];
}

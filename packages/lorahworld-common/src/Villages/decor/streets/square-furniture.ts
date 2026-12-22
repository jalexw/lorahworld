// square-furniture.ts
//
// What makes the square a place: benches looking on to the fountain or the
// well, flower beds and more benches along its edge, goods stacked by the
// stalls. The middle of it, the ways across it from road to road and the
// ground before every door and villager stay open.

import type { IVillageDecorPass } from "../VillageDecor";
import { strewMarketClutter } from "./market-clutter";
import { setSquareBenches } from "./square-benches";
import { lineSquareEdge } from "./square-edge";

export const SQUARE_FURNITURE_PASS_ID = "square_furniture" as const satisfies string;

export const SQUARE_FURNITURE_PASS: IVillageDecorPass = {
  pass_id: SQUARE_FURNITURE_PASS_ID,
  stands_on: ["square"],
  run(context) {
    const { streetscape } = context.spec;
    if (streetscape) {
      setSquareBenches(context, streetscape);
      strewMarketClutter(context);
      lineSquareEdge(context, streetscape);
    }
  },
};

// street-greenery.ts
//
// What grows along the streets: a tree or two at the square's corners,
// trees along a town's main roads, and hedgerows where no lot fronts a
// street.

import type { IVillageDecorPass } from "../VillageDecor";
import { growHedgerows } from "./hedgerows";
import { plantSquareTrees, plantStreetTrees } from "./street-trees";

export const STREET_GREENERY_PASS_ID = "street_greenery" as const satisfies string;

export const STREET_GREENERY_PASS: IVillageDecorPass = {
  pass_id: STREET_GREENERY_PASS_ID,
  // The square, for the trees at its corners and the seats round them; street trees' crowns lean over the road
  stands_on: ["square"],
  hangs_over: true,
  run(context) {
    const { streetscape } = context.spec;
    if (!streetscape) {
      return;
    }
    plantSquareTrees(context, streetscape.square_trees);
    if (streetscape.street_tree_spacing) {
      plantStreetTrees(context, streetscape.street_tree_spacing);
    }
    growHedgerows(context);
  },
};

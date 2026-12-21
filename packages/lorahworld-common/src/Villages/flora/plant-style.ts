// plant-style.ts
//
// A village's style as it is planted where the village stands: what is
// built stays the style's, what grows becomes the flora's — so the decor
// passes read one palette, whichever of the two an entry came from. Pure.

import type { BlockType } from "@/Blocks/BlockType";
import type { IVillageStyle } from "../village-styles";
import type { IVillageFlora } from "./VillageFlora";

export function plantVillageStyle(style: IVillageStyle, { planting }: IVillageFlora): IVillageStyle {
  if (!planting) {
    return style;
  }
  const { palette } = style;
  // Where no hedge grows, the style's fence or wall stands wherever one would
  const hedge: BlockType = planting.hedges > 0 ? palette.hedge : palette.yard_boundary;
  return {
    ...style,
    palette: {
      ...palette,
      hedge,
      flowers: planting.flowers,
      yards: {
        front_hedges: palette.yards.front_hedges * planting.hedges,
        back_hedges: palette.yards.back_hedges * planting.hedges,
        trees: planting.yard_trees,
        crops: planting.crops,
      },
      streets: {
        ...palette.streets,
        boundary: palette.streets.boundary === palette.hedge ? hedge : palette.streets.boundary,
        street_trees: planting.street_trees,
        square_trees: planting.square_trees,
        trees: planting.trees,
      },
    },
  };
}

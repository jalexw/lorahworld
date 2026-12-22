// plant-style.ts
//
// A village's style as it is planted where the village stands: what is
// built stays the style's, what grows becomes the flora's — so the decor
// passes read one palette, whichever of the two an entry came from — and
// the land has its say in how often each prefab is built. Pure.

import type { BlockType } from "@/Blocks/BlockType";
import type { PrefabId } from "@/Prefabs/PrefabType";
import type { IVillageStyle } from "../village-styles";
import type { IVillageFlora } from "./VillageFlora";

/** A style's building weights, each times what the land makes of that prefab. */
function builtOn(
  weights: IVillageStyle["weights"],
  builds: NonNullable<IVillageFlora["builds"]>,
): IVillageStyle["weights"] {
  const built: Partial<Record<PrefabId, number>> = { ...weights };
  for (const [prefab_id, times] of Object.entries(builds) as [PrefabId, number][]) {
    built[prefab_id] = (built[prefab_id] ?? 1) * times;
  }
  return built;
}

export function plantVillageStyle(style: IVillageStyle, { planting, builds }: IVillageFlora): IVillageStyle {
  if (builds) {
    style = { ...style, weights: builtOn(style.weights, builds) };
  }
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

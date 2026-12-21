// block-weather-profile.ts
//
// How each block type takes the weather: how far it leans and flutters in
// the wind (grass and flowers the most, crops a little less, bushes
// gently, banners flapping, leaf cubes a subtle rustle, ivy's outer leaves
// a shiver, a cobweb a tremble, everything else not at all) and how much the rain darkens and glosses it (stone, wood
// and brick fully, foliage less, straw like cloth; ice, still water,
// portals, a burning campfire, a window's glass and a fountain's water not at all). A material's profile becomes its own uniforms in the block
// weather shader patch (`block-weather-shader.ts`), so every block
// material compiles the same patched program. Pure.

import {
  getBlockTypeDefinition,
  isLeafBlockType,
  isPortalBlockType,
  type BlockType,
} from "@lorahworld/common/Blocks";
import { CROP_SOIL_GROUP } from "../farm-block-appearance";
import { WINDOW_GLASS_GROUP } from "../village-block-appearance";
import { FOUNTAIN_WATER_GROUP } from "../fountain-block-appearance";
import { WALL_BANNER_CLOTH_GROUP } from "../fortress/wall-banner-geometry";

export interface IBlockWeatherProfile {
  /** How far its top leans downwind in a full wind (world units). */
  readonly lean: number;
  /** How far it flutters either way (world units) — a hint of it in still air. */
  readonly flutter: number;
  /** How fast it flutters (radians per second). */
  readonly flutter_speed: number;
  /**
   * How much each vertex keeps its own beat, in [0, 1]: 0 sways a plant
   * as one by where it stands, 1 moves every vertex by where it is — what
   * leaf cubes need, so the corners neighbours share move together and
   * never crack apart.
   */
  readonly phase_by_vertex: number;
  /** How much the rain darkens and glosses it, in [0, 1]. */
  readonly wet: number;
}

/** Still, and wet through in the rain — stone, wood, brick. */
export const SOLID_BLOCK_WEATHER: IBlockWeatherProfile = {
  lean: 0,
  flutter: 0,
  flutter_speed: 0,
  phase_by_vertex: 0,
  wet: 1,
};

/** Untouched by the weather: ice and still water (already glossy), portals, a campfire, a lantern. */
export const WEATHERPROOF_BLOCK: IBlockWeatherProfile = { ...SOLID_BLOCK_WEATHER, wet: 0 };

/** Tall grass, flowers, ferns: the most give. */
export const PLANT_BLOCK_WEATHER: IBlockWeatherProfile = {
  lean: 0.13,
  flutter: 0.045,
  flutter_speed: 2.4,
  phase_by_vertex: 0.15,
  wet: 0.45,
};

/** A crop's stalks: a field rippling, a little stiffer than grass. */
export const CROP_BLOCK_WEATHER: IBlockWeatherProfile = {
  lean: 0.09,
  flutter: 0.035,
  flutter_speed: 2,
  phase_by_vertex: 0.15,
  wet: 0.45,
};

/** Bushes and berry bushes: a gentle stir. */
export const BUSH_BLOCK_WEATHER: IBlockWeatherProfile = {
  lean: 0.045,
  flutter: 0.02,
  flutter_speed: 1.7,
  phase_by_vertex: 0.1,
  wet: 0.6,
};

/** A banner's cloth: flapping quickly, rippling along its length. */
export const BANNER_BLOCK_WEATHER: IBlockWeatherProfile = {
  lean: 0.06,
  flutter: 0.05,
  flutter_speed: 4.2,
  phase_by_vertex: 0.6,
  wet: 0.6,
};

/** Leaf cubes: a subtle rustle, every vertex by where it is (see `phase_by_vertex`). */
export const LEAF_BLOCK_WEATHER: IBlockWeatherProfile = {
  lean: 0.02,
  flutter: 0.022,
  flutter_speed: 1.5,
  phase_by_vertex: 1,
  wet: 0.7,
};

/** Ivy on a wall: its outer leaves shiver, every vertex by where it is, never leaning off the stone. */
export const IVY_BLOCK_WEATHER: IBlockWeatherProfile = {
  lean: 0,
  flutter: 0.014,
  flutter_speed: 1.8,
  phase_by_vertex: 1,
  wet: 0.7,
};

/** A cobweb: the faintest tremble, and the rain hardly shows on it. */
export const COBWEB_BLOCK_WEATHER: IBlockWeatherProfile = {
  lean: 0.012,
  flutter: 0.01,
  flutter_speed: 1.2,
  phase_by_vertex: 0.3,
  wet: 0.2,
};

/** Cloth and straw and rind, and snow, which only greys a little in the rain. */
const CLOTH_BLOCK_WEATHER: IBlockWeatherProfile = { ...SOLID_BLOCK_WEATHER, wet: 0.6 };
/** A clipped hedge: too dense to stir — solid, it must not part from its neighbours — and it soaks like leaves. */
export const HEDGE_BLOCK_WEATHER: IBlockWeatherProfile = { ...SOLID_BLOCK_WEATHER, wet: LEAF_BLOCK_WEATHER.wet };
const RIND_BLOCK_WEATHER: IBlockWeatherProfile = { ...SOLID_BLOCK_WEATHER, wet: 0.8 };
const SNOW_BLOCK_WEATHER: IBlockWeatherProfile = { ...SOLID_BLOCK_WEATHER, wet: 0.25 };

/**
 * The weather profile of one material of a block type: `group` is the
 * material's index in a material array (the crop's soil and stalks differ).
 */
export function blockWeatherProfile(block_type: BlockType, group: number = 0): IBlockWeatherProfile {
  if (
    block_type === "ICE" ||
    block_type === "STILL_WATER" ||
    block_type === "CAMPFIRE" ||
    block_type === "LANTERN" ||
    block_type === "CANDLES" ||
    isPortalBlockType(block_type)
  ) {
    return WEATHERPROOF_BLOCK;
  }
  if (isLeafBlockType(block_type)) {
    return LEAF_BLOCK_WEATHER;
  }
  if (block_type === "HEDGE") {
    return HEDGE_BLOCK_WEATHER;
  }
  if (block_type === "COBWEB") {
    return COBWEB_BLOCK_WEATHER;
  }
  switch (getBlockTypeDefinition(block_type).shape) {
    case "cross":
      return PLANT_BLOCK_WEATHER;
    case "crop":
      return group === CROP_SOIL_GROUP ? SOLID_BLOCK_WEATHER : CROP_BLOCK_WEATHER;
    case "bush":
    case "berry_bush":
      return BUSH_BLOCK_WEATHER;
    case "banner":
      return BANNER_BLOCK_WEATHER;
    case "carpet":
    case "basket":
    // The bed's blanket and mattress soak like cloth (its oak frame with them)
    case "bed":
      return CLOTH_BLOCK_WEATHER;
    case "wall_banner":
      // The cloth soaks like cloth; the rod wets like iron
      return group === WALL_BANNER_CLOTH_GROUP ? CLOTH_BLOCK_WEATHER : SOLID_BLOCK_WEATHER;
    case "ivy":
      return IVY_BLOCK_WEATHER;
    case "pumpkin":
      return RIND_BLOCK_WEATHER;
    case "window":
      // The oak frame wets; the glass is glossy already
      return group === WINDOW_GLASS_GROUP ? WEATHERPROOF_BLOCK : SOLID_BLOCK_WEATHER;
    case "fountain":
      // The stone wets; the water is wet already
      return group === FOUNTAIN_WATER_GROUP ? WEATHERPROOF_BLOCK : SOLID_BLOCK_WEATHER;
    default:
      if (block_type === "HAY_BALE" || block_type === "THATCH" || block_type === "THATCH_STAIRS") {
        return CLOTH_BLOCK_WEATHER;
      }
      return block_type === "SNOW" ? SNOW_BLOCK_WEATHER : SOLID_BLOCK_WEATHER;
  }
}

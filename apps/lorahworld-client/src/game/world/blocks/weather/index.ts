// The weather on the blocks: wind sway and wetness, patched into every block
// material at creation and driven by one shared set of uniforms.

export {
  BANNER_CLOTH_BOTTOM_Y,
  BANNER_CLOTH_MIN_Z,
  BANNER_CLOTH_TOP_Y,
  BLOCK_SWAY_ATTRIBUTE,
  blockShapeSwayWeight,
  computeBlockSwayWeights,
  setBlockSwayWeights,
  swayBend,
} from "./block-sway-weights";
export {
  BANNER_BLOCK_WEATHER,
  BUSH_BLOCK_WEATHER,
  CROP_BLOCK_WEATHER,
  LEAF_BLOCK_WEATHER,
  PLANT_BLOCK_WEATHER,
  SOLID_BLOCK_WEATHER,
  WEATHERPROOF_BLOCK,
  blockWeatherProfile,
  type IBlockWeatherProfile,
} from "./block-weather-profile";
export {
  advanceBlockWeatherUniforms,
  blockWeatherUniforms,
  blockWindForce,
  createBlockWeatherUniforms,
  type IBlockWeatherUniforms,
} from "./block-weather-uniforms";
export {
  BLOCK_WEATHER_ANCHORS,
  BLOCK_WEATHER_PROGRAM_KEY,
  applyBlockWeather,
  blockWeatherMaterialUniforms,
  patchBlockWeatherShaders,
  type IBlockWeatherMaterialUniforms,
} from "./block-weather-shader";
export { withBlockWeather } from "./block-material-weather";
export { BlockWeatherDriver } from "./BlockWeatherDriver";

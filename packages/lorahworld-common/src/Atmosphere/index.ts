// Per-world atmosphere: the atmosphere type registry (sky, fog, light, sun
// and stars, daylight cycle and the weather pattern each type allows), the
// weather conditions and the server-side weather simulation, plus the pure
// resolver the client draws from.

export {
  WEATHER_CONDITIONS,
  WEATHER_CONDITION_DEFINITIONS,
  isValidWeatherCondition,
  createWeatherConditionSchema,
  getWeatherConditionDefinition,
  listWeatherConditionDefinitions,
  type WeatherCondition,
  type PrecipitationKind,
  type IWeatherConditionDefinition,
} from "./WeatherCondition";

export {
  ATMOSPHERE_TYPE_IDS,
  ATMOSPHERE_TYPE_DEFINITIONS,
  DEFAULT_ATMOSPHERE_TYPE_ID,
  isValidAtmosphereTypeId,
  createAtmosphereTypeIdSchema,
  getAtmosphereTypeDefinition,
  listAtmosphereTypeDefinitions,
  listPossibleWeatherConditions,
  atmosphereSupportsWeather,
  type AtmosphereTypeId,
  type HexColor,
  type IAtmosphereFog,
  type IAtmosphereLook,
  type IAtmosphereWeatherPattern,
  type IAtmosphereTypeDefinition,
} from "./AtmosphereType";

export {
  advanceWeather,
  setWeather,
  pickNextWeather,
  rollWeatherSpellTicks,
  type IWeatherState,
  type IAdvanceWeatherOpts,
  type IAdvanceWeatherResult,
  type TWeatherRoll,
  type TSetWeatherFailureCode,
  type TSetWeatherResult,
} from "./weather-simulation";

export {
  resolveAtmosphereLook,
  hexToRgb,
  lerp,
  lerpRgb,
  OVERCAST_SKY_DAY,
  OVERCAST_SKY_NIGHT,
  type RgbColor,
  type IResolvedAtmosphereLook,
  type IResolveAtmosphereLookOpts,
} from "./atmosphere-look";

export {
  STARS_APPEAR_BELOW_DAYLIGHT,
  getStarlightFactor,
  resolveCelestialVisibility,
  type ICelestialVisibility,
} from "./celestial-visibility";

export {
  DARKNESS_LIGHT_LEVEL,
  getWorldLightLevel,
  isWorldDark,
  type IWorldLightSource,
} from "./world-light";

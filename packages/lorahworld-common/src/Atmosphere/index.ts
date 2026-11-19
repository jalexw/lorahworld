// Per-world atmosphere: the atmosphere type registry (sky, fog, light, sun,
// moon and stars, daylight cycle and the weather pattern each type allows),
// the weather conditions and the server-side weather simulation, the moon's
// cycle, plus the pure resolver the client draws from.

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
  isOpenSkyAtmosphere,
  type AtmosphereTypeId,
  type HexColor,
  type IAtmosphereFog,
  type IAtmosphereViewFog,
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
  getDuskGlowFactor,
  DUSK_GLOW_DAYLIGHT_REACH,
  DUSK_GLOW_HORIZON_TINT,
  DUSK_GLOW_OVERCAST_DAMPING,
  MOONLIGHT_AMBIENT,
  type IResolvedAtmosphereLook,
  type IResolveAtmosphereLookOpts,
} from "./atmosphere-look";

export {
  hexToRgb,
  lerp,
  lerpRgb,
  clamp01,
  smoothstep,
  OVERCAST_SKY_DAY,
  OVERCAST_SKY_NIGHT,
  OVERCAST_ZENITH_DAY,
  OVERCAST_ZENITH_NIGHT,
  type RgbColor,
} from "./sky-color";

export {
  getDawnMistFactor,
  resolveAtmosphereFog,
  DAWN_MIST_GATHERS_FROM_PHASE,
  DAWN_MIST_THICKEST_UNTIL_PHASE,
  DAWN_MIST_GONE_BY_PHASE,
  type IResolveAtmosphereFogOpts,
} from "./atmosphere-fog";

export {
  STARS_APPEAR_BELOW_DAYLIGHT,
  MOON_BRIGHTENS_BELOW_DAYLIGHT,
  MOON_DAYTIME_VISIBILITY,
  getStarlightFactor,
  getMoonNightFactor,
  resolveCelestialVisibility,
  type ICelestialVisibility,
} from "./celestial-visibility";

export {
  MOON_CYCLE_DAYS,
  MOON_CYCLE_OFFSET_DAYS,
  MOON_PHASE_NAMES,
  BLOOD_MOON_EVERY_FULL_MOONS,
  BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER,
  FULL_MOON_MONSTER_SPAWN_MULTIPLIER,
  getMoonCyclePhase,
  getMoonCycleIndex,
  getMoonIllumination,
  getMoonPhaseName,
  getMoonPhaseDisplayName,
  isBloodMoon,
  isMoonlitNight,
  getMoonMonsterSpawnMultiplier,
  type MoonPhaseName,
} from "./moon";

export {
  DARKNESS_LIGHT_LEVEL,
  getWorldLightLevel,
  isWorldDark,
  type IWorldLightSource,
} from "./world-light";

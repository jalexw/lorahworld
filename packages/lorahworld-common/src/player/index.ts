export { DefaultCharacterAppearance } from "./DefaultCharacterAppearance";
export { createPlayerAppearanceDefinitionSchema } from "./player-appearance-definition";
export type { PlayerAppearanceDefinition } from "./player-appearance-definition";

export { validEyeTypes } from "./valid-eye-styles";
export type { EyeType } from "./valid-eye-styles";
export { validHairTypes } from "./valid-hair-styles";
export type { HairStyle } from "./valid-hair-styles";
export { validBodyTypes, isBodyType } from "./valid-body-types";
export {
  validMouthStyles,
  validNoseStyles,
  validChinStyles,
  isMouthStyle,
  isNoseStyle,
  isChinStyle,
  validEarStyles,
  isEarStyle,
  DEFAULT_EAR_STYLE,
  CHEEKBONES_RANGE,
  BLUSH_RANGE,
  FRECKLES_RANGE,
  EYE_SPACING_RANGE,
  SMILE_RANGE,
  NOSE_SIZE_RANGE,
  DEFAULT_MOUTH_STYLE,
  DEFAULT_NOSE_STYLE,
  DEFAULT_CHIN_STYLE,
  resolveFaceFeatures,
} from "./face-features";
export type {
  MouthStyle,
  NoseStyle,
  ChinStyle,
  EarStyle,
  IFaceFeatureRange,
  IFaceFeatures,
  TFaceFeaturesAppearance,
} from "./face-features";
export type { BodyType } from "./valid-body-types";

export {
  CHARACTER_HEIGHT_SCALE,
  getCharacterHeightScale,
} from "./character-height";

export { createCharacterNameSchema } from "./character-name-schema";
export type { CharacterName } from "./character-name-schema";

export { createCharacterSchema } from "./character-schema";
export type { Character } from "./character-schema";

export { PlayerModelShape } from "./PlayerModelShape";
export type { PlayerModelShapeOptions } from "./PlayerModelShape";
export type { IPlayerModelShape } from "./IPlayerModelShape";
export { createPlayerModelShape } from "./create-player-model-shape";
export type { TRigShapedAppearance } from "./create-player-model-shape";

export {
  rigStyleIds,
  isRigStyleId,
  DEFAULT_RIG_STYLE_ID,
  RETIRED_RIG_STYLE_IDS,
  migrateRigStyleId,
  RIG_STYLES,
  getRigProportions,
  listRigStyles,
  resolveRigStyleId,
  resolveRigProportions,
  CLASSIC_RIG,
  PETITE_RIG,
} from "./rig";
export type { RigStyleId, RigProportions, ILimbSegmentRadii, TRigStyledAppearance } from "./rig";

export {
  CROUCH_THIGH_ROTATION_RADIANS,
  CROUCH_KNEE_BEND_RADIANS,
  CROUCH_TORSO_LEAN_RADIANS,
  getBentLegAnkleRise,
  getCrouchHipDrop,
  getCrouchEyeDrop,
  getCrouchHeadTopDrop,
} from "./crouch-pose";

export {
  getSpellCastHeight,
  getCharacterEyeHeight,
  getCharacterCrouchEyeDrop,
  getCharacterStandingHeight,
  getPlayerBodyHeight,
  getPlayerHitboxCenterHeight,
  getPlayerHitboxRadius,
  getThrownItemReleaseHeight,
  getDeathDropReleaseHeight,
  getPlayerCollisionBody,
  getCharacterCrouchingHeight,
} from "./character-metrics";
export type { TMeasuredAppearance } from "./character-metrics";

export { createPlayerMovementEventSchema } from "./PlayerMovementEvent";
export type { PlayerMovementEvent } from "./PlayerMovementEvent";

export {
  createPlayerStateUpdatedEventSchema,
  createPlayerStatusEffectWireSchema,
} from "./PlayerStateUpdatedEvent";
export type {
  PlayerStateUpdatedEvent,
  PlayerStatusEffectWire,
} from "./PlayerStateUpdatedEvent";

export { createReportPlayerDetailsEventSchema } from './ReportPlayerDetailsEvent';
export type { ReportPlayerDetailsEvent } from './ReportPlayerDetailsEvent';

export {
  createPersistedCharacterStateSchema,
  createPersistedCharacterLocationSchema,
  createPersistedCharacterVitalsSchema,
} from "./persisted-character-state";
export type {
  PersistedCharacterState,
  PersistedCharacterLocation,
  PersistedCharacterVitals,
} from "./persisted-character-state";

export {
  MAX_PLAYER_SPAWN_POINTS,
  createPlayerSpawnPointSchema,
  createPlayerSpawnPointsSchema,
  findSpawnPointInWorld,
  withSpawnPointInWorld,
  normalizePlayerSpawnPoints,
} from "./spawn-points";
export type { IPlayerSpawnPoint } from "./spawn-points";

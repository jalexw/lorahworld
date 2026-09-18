export { DefaultCharacterAppearance } from "./DefaultCharacterAppearance";
export { createPlayerAppearanceDefinitionSchema } from "./player-appearance-definition";
export type { PlayerAppearanceDefinition } from "./player-appearance-definition";

export { validEyeTypes } from "./valid-eye-styles";
export type { EyeType } from "./valid-eye-styles";
export { validHairTypes } from "./valid-hair-styles";
export type { HairStyle } from "./valid-hair-styles";
export { validBodyTypes } from "./valid-body-types";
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

export { createPlayerMovementEventSchema } from "./PlayerMovementEvent";
export type { PlayerMovementEvent } from "./PlayerMovementEvent";

export { createPlayerStateUpdatedEventSchema } from "./PlayerStateUpdatedEvent";
export type { PlayerStateUpdatedEvent } from "./PlayerStateUpdatedEvent";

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

import CurrentCharacterAppearanceConfigVersion from "./CurrentCharacterAppearanceConfigVersion";
import type { PlayerAppearanceDefinition } from "./player-appearance-definition";
import {
  BLUSH_RANGE,
  CHEEKBONES_RANGE,
  FRECKLES_RANGE,
  DEFAULT_CHIN_STYLE,
  DEFAULT_MOUTH_STYLE,
  DEFAULT_NOSE_STYLE,
  EYE_SPACING_RANGE,
  NOSE_SIZE_RANGE,
  SMILE_RANGE,
} from "./face-features";

export const DefaultCharacterAppearance = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#fdbcb4",
  bodyScale: 1,
  headScale: 1,
  height: 1,
  bodyType: "male",
  eyeColor: "#3b82f6",
  eyeSize: 1,
  eyeType: "round",
  hairColor: "#8b4513",
  hairStyle: "short",
  shirtColor: "#ef4444",
  pantsColor: "#3b82f6",
  shoeColor: "#1f2937",
  cheekbones: CHEEKBONES_RANGE.default,
  eyeSpacing: EYE_SPACING_RANGE.default,
  mouthStyle: DEFAULT_MOUTH_STYLE,
  smile: SMILE_RANGE.default,
  noseStyle: DEFAULT_NOSE_STYLE,
  noseSize: NOSE_SIZE_RANGE.default,
  chinStyle: DEFAULT_CHIN_STYLE,
  blush: BLUSH_RANGE.default,
  freckles: FRECKLES_RANGE.default,
} as const satisfies PlayerAppearanceDefinition;

export default DefaultCharacterAppearance;

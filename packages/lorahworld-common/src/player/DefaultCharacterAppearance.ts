import CurrentCharacterAppearanceConfigVersion from "./CurrentCharacterAppearanceConfigVersion";
import type { PlayerAppearanceDefinition } from "./player-appearance-definition";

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
} as const satisfies PlayerAppearanceDefinition;

export default DefaultCharacterAppearance;

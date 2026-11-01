import CurrentCharacterAppearanceConfigVersion from "./CurrentCharacterAppearanceConfigVersion";
import type { PlayerAppearanceDefinition } from "./player-appearance-definition";

/**
 * The look every new character starts from (and the editor resets to):
 * Lorah — a freckled, rosy-cheeked girl on the petite build, with big lashed blue eyes and
 * long golden hair swept to one side, in a periwinkle top and brown
 * trousers. The client's "Lorah" preset is this appearance.
 *
 * It is also what a saved appearance falls back to for any field it does
 * not carry (the face's numeric settings fall back to their ranges'
 * defaults instead — see `resolveFaceFeatures` — and a missing rig style
 * to the classic build — see `resolveRigStyleId`).
 */
export const DefaultCharacterAppearance = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#fdbcb4",
  bodyType: "female",
  rigStyle: "petite",
  bodyScale: 1,
  headScale: 1,
  height: 1,
  eyeColor: "#3b82f6",
  eyeSize: 1.2,
  eyeType: "lashes",
  hairColor: "#d4a24c",
  hairStyle: "long_swept",
  shirtColor: "#5a78c8",
  pantsColor: "#4b3022",
  shoeColor: "#8b4513",
  hasGlasses: false,
  cheekbones: 0,
  eyeSpacing: 1.05,
  mouthStyle: "lips",
  smile: 0.8,
  noseStyle: "pointed",
  noseSize: 0.7,
  chinStyle: "round",
  earStyle: "round",
  blush: 1,
  freckles: 0.9,
} as const satisfies PlayerAppearanceDefinition;

export default DefaultCharacterAppearance;

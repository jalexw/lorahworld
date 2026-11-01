import { CurrentCharacterAppearanceConfigVersion } from "@/player/CurrentCharacterAppearanceConfigVersion";
import { CHARACTER_HEIGHT_SCALE } from "@/player/character-height";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";

/**
 * The look of a goblin: the player character rig dressed as a short,
 * green-skinned, yellow-eyed creature in scraps of leather (the client adds
 * horns on top). It lives here rather than on the client because the goblin's
 * combat hitbox is derived from this appearance's height exactly the way a
 * player's is — so the target the server simulates is the body the client
 * draws, by construction.
 */
export const GOBLIN_APPEARANCE = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#5f9e3a",
  eyeColor: "#f2d33c",
  eyeType: "cat",
  eyeSize: 1.15,
  hairStyle: "bald",
  hairColor: "#1f2a12",
  bodyType: "male",
  bodyScale: 0.9,
  headScale: 1.15,
  // As short as the rig goes: goblins are small
  height: CHARACTER_HEIGHT_SCALE.min,
  shirtColor: "#6b4a26",
  pantsColor: "#3f3324",
  shoeColor: "#241c13",
  hasGlasses: false,
  // A long, hooked nose over a sharp chin and a sneering grin
  noseStyle: "pointed",
  noseSize: 1.4,
  chinStyle: "pointed",
  earStyle: "elf",
  cheekbones: 0.8,
  mouthStyle: "grin",
  smile: -0.3,
  // No rosy cheeks on a monster
  blush: 0,
} as const satisfies PlayerAppearanceDefinition;

export default GOBLIN_APPEARANCE;

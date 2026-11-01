import { CurrentCharacterAppearanceConfigVersion } from "@/player/CurrentCharacterAppearanceConfigVersion";
import { CHARACTER_HEIGHT_SCALE } from "@/player/character-height";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";

/**
 * The look of an evil wizard: the player character rig dressed as a tall,
 * gaunt figure with sallow skin, red eyes and a mane of white hair, robed in
 * deep purple (the client adds a pointed hat and puts a fire staff in its
 * hand). Like the goblin's, it lives in common because the wizard's combat
 * hitbox and the height its fireballs leave from are derived from this
 * appearance the way a player's are.
 */
export const EVIL_WIZARD_APPEARANCE = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#c9c2b0",
  eyeColor: "#d92020",
  eyeType: "sleepy",
  eyeSize: 1,
  hairStyle: "long",
  hairColor: "#e6e2d8",
  bodyType: "male",
  bodyScale: 0.9,
  headScale: 1,
  // As tall as the rig goes: wizards loom
  height: CHARACTER_HEIGHT_SCALE.max,
  shirtColor: "#3a1f5e",
  pantsColor: "#2a1745",
  shoeColor: "#141018",
  hasGlasses: false,
  // A gaunt face: a long, bent nose, high cheekbones and a cold smirk
  noseStyle: "roman",
  noseSize: 1.2,
  chinStyle: "strong",
  earStyle: "pointed",
  cheekbones: 1,
  mouthStyle: "smirk",
  smile: 0.2,
  // No rosy cheeks on a monster
  blush: 0,
} as const satisfies PlayerAppearanceDefinition;

export default EVIL_WIZARD_APPEARANCE;

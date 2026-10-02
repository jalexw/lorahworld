import {
  DefaultCharacterAppearance,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";

/**
 * A ready-made character the editor's "Presets" section offers. Choosing one
 * replaces *every* appearance setting with the preset's, so each preset is a
 * complete appearance rather than a partial override.
 */
export interface CharacterAppearancePreset {
  /** Stable identifier (React keys, tests). */
  readonly id: string;
  /** The preset's name as the editor shows it. */
  readonly name: string;
  /** One line describing the look. */
  readonly description: string;
  readonly appearance: PlayerAppearanceDefinition;
}

const alex: CharacterAppearancePreset = {
  id: "alex",
  name: "Alex",
  description: "A brown-eyed boy with brown hair combed over faded sides.",
  appearance: {
    version: DefaultCharacterAppearance.version,
    skinColor: "#f3d5ab",
    bodyType: "male",
    rigStyle: "classic",
    bodyScale: 1,
    headScale: 1,
    height: 1,
    eyeColor: "#6b4423",
    eyeSize: 1,
    eyeType: "round",
    hairColor: "#5a3a1e",
    hairStyle: "combover",
    shirtColor: "#10b981",
    pantsColor: "#1f2937",
    shoeColor: "#8b4513",
    hasGlasses: false,
    cheekbones: 0.4,
    eyeSpacing: 1,
    mouthStyle: "grin",
    smile: 0.4,
    noseStyle: "button",
    noseSize: 1,
    chinStyle: "square",
    blush: 0.4,
  },
};

const lorah: CharacterAppearancePreset = {
  id: "lorah",
  name: "Lorah",
  description: "A blue-eyed girl with long blonde hair, on the petite build.",
  appearance: {
    version: DefaultCharacterAppearance.version,
    skinColor: "#fdbcb4",
    bodyType: "female",
    rigStyle: "petite",
    bodyScale: 1,
    headScale: 1,
    height: 0.95,
    eyeColor: "#3b82f6",
    eyeSize: 1.1,
    eyeType: "oval",
    hairColor: "#f5d76e",
    hairStyle: "long",
    shirtColor: "#8b5cf6",
    pantsColor: "#3b82f6",
    shoeColor: "#ffffff",
    hasGlasses: false,
    cheekbones: 0.2,
    eyeSpacing: 1.05,
    mouthStyle: "lips",
    smile: 0.5,
    noseStyle: "button",
    noseSize: 0.9,
    chinStyle: "pointed",
    blush: 0.7,
  },
};

/** The presets in the order the editor lists them. */
export const CHARACTER_APPEARANCE_PRESETS: readonly CharacterAppearancePreset[] =
  [alex, lorah];

export default CHARACTER_APPEARANCE_PRESETS;

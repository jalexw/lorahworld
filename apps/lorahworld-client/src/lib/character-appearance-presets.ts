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
    freckles: 0,
  },
};

const lorah: CharacterAppearancePreset = {
  id: "lorah",
  name: "Lorah",
  description:
    "A freckled, rosy-cheeked girl with big lashed blue eyes and long blonde hair swept to one side, in a periwinkle sweater.",
  appearance: {
    version: DefaultCharacterAppearance.version,
    skinColor: "#fdbcb4",
    bodyType: "female",
    rigStyle: "chibi",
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
    blush: 1,
    freckles: 0.9,
  },
};

/** The presets in the order the editor lists them. */
export const CHARACTER_APPEARANCE_PRESETS: readonly CharacterAppearancePreset[] =
  [alex, lorah];

export default CHARACTER_APPEARANCE_PRESETS;

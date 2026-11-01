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
    earStyle: "round",
    blush: 0.4,
    freckles: 0,
  },
};

/** Lorah is the default look every new character starts from. */
const lorah: CharacterAppearancePreset = {
  id: "lorah",
  name: "Lorah",
  description:
    "A freckled, rosy-cheeked girl with big lashed blue eyes and long blonde hair swept to one side, in a periwinkle sweater. The default look.",
  appearance: { ...DefaultCharacterAppearance },
};

/** The presets in the order the editor lists them. */
export const CHARACTER_APPEARANCE_PRESETS: readonly CharacterAppearancePreset[] =
  [alex, lorah];

export default CHARACTER_APPEARANCE_PRESETS;

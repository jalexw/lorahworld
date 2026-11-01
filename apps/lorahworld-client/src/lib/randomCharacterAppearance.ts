import {
  DefaultCharacterAppearance,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import {
  type AppearanceNumericRange,
  BODY_SCALE_RANGE,
  BODY_TYPE_OPTIONS,
  BLUSH_SLIDER,
  FRECKLES_SLIDER,
  CHARACTER_HEIGHT_RANGE,
  CHEEKBONES_SLIDER,
  CHIN_STYLE_OPTIONS,
  EAR_STYLE_OPTIONS,
  EYE_SPACING_SLIDER,
  MOUTH_STYLE_OPTIONS,
  NOSE_SIZE_SLIDER,
  NOSE_STYLE_OPTIONS,
  SMILE_SLIDER,
  EYE_COLOR_PRESETS,
  EYE_SIZE_RANGE,
  EYE_TYPE_OPTIONS,
  HAIR_COLOR_PRESETS,
  HAIR_STYLE_OPTIONS,
  HEAD_SCALE_RANGE,
  PANTS_COLOR_PRESETS,
  RIG_STYLE_OPTIONS,
  SHIRT_COLOR_PRESETS,
  SHOE_COLOR_PRESETS,
  SKIN_COLOR_PRESETS,
} from "@/lib/character-appearance-options";

/** Returns a number in `[0, 1)`, like `Math.random`. */
export type RandomNumberGenerator = () => number;

function pick<T>(options: readonly T[], random: RandomNumberGenerator): T {
  const index: number = Math.min(
    options.length - 1,
    Math.floor(random() * options.length),
  );
  return options[index] as T;
}

/**
 * Roll a value on one of the editor's sliders: always a multiple of the
 * slider's step, so the randomized value is one the slider can show exactly
 * (and does not come back as 0.7000000000000001).
 */
function pickOnSlider(
  { min, max, step }: AppearanceNumericRange,
  random: RandomNumberGenerator,
): number {
  const steps: number = Math.round((max - min) / step);
  const rolled: number = min + Math.round(random() * steps) * step;
  // Rounding to the step's precision keeps binary floating point noise out of
  // the exported appearance JSON.
  const decimals: number = Math.max(0, -Math.floor(Math.log10(step)));
  return Number(rolled.toFixed(decimals));
}

/** Chance a randomized character comes out wearing glasses. */
const GLASSES_CHANCE = 0.25;

/** How often a random character is freckled. */
const FRECKLES_CHANCE = 0.35;

/**
 * Build a complete, valid appearance by rolling every option the character
 * editor exposes. Colours come from the editor's own swatches, so the result
 * always looks like a character somebody could have built by hand.
 *
 * The generator is injectable so tests can roll deterministically.
 */
export function randomCharacterAppearance(
  random: RandomNumberGenerator = Math.random,
): PlayerAppearanceDefinition {
  return {
    version: DefaultCharacterAppearance.version,
    skinColor: pick(SKIN_COLOR_PRESETS, random),
    bodyType: pick(BODY_TYPE_OPTIONS, random),
    rigStyle: pick(RIG_STYLE_OPTIONS, random),
    bodyScale: pickOnSlider(BODY_SCALE_RANGE, random),
    headScale: pickOnSlider(HEAD_SCALE_RANGE, random),
    height: pickOnSlider(CHARACTER_HEIGHT_RANGE, random),
    eyeColor: pick(EYE_COLOR_PRESETS, random),
    eyeSize: pickOnSlider(EYE_SIZE_RANGE, random),
    eyeType: pick(EYE_TYPE_OPTIONS, random),
    hairColor: pick(HAIR_COLOR_PRESETS, random),
    hairStyle: pick(HAIR_STYLE_OPTIONS, random),
    shirtColor: pick(SHIRT_COLOR_PRESETS, random),
    pantsColor: pick(PANTS_COLOR_PRESETS, random),
    shoeColor: pick(SHOE_COLOR_PRESETS, random),
    hasGlasses: random() < GLASSES_CHANCE,
    cheekbones: pickOnSlider(CHEEKBONES_SLIDER, random),
    eyeSpacing: pickOnSlider(EYE_SPACING_SLIDER, random),
    mouthStyle: pick(MOUTH_STYLE_OPTIONS, random),
    smile: pickOnSlider(SMILE_SLIDER, random),
    noseStyle: pick(NOSE_STYLE_OPTIONS, random),
    noseSize: pickOnSlider(NOSE_SIZE_SLIDER, random),
    chinStyle: pick(CHIN_STYLE_OPTIONS, random),
    earStyle: pick(EAR_STYLE_OPTIONS, random),
    blush: pickOnSlider(BLUSH_SLIDER, random),
    // Freckles on about a third of random characters
    freckles: random() < FRECKLES_CHANCE ? pickOnSlider(FRECKLES_SLIDER, random) : 0,
  };
}

export default randomCharacterAppearance;

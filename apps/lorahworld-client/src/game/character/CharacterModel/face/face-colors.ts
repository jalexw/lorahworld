import { Color } from "three";

/** The colours a face is drawn in beyond the skin. */
export interface FaceColors {
  /** The lips: the skin flushed toward rose. */
  readonly lip: string;
  /** The line where closed lips meet: a deeper shade of the lips. */
  readonly mouthLine: string;
  readonly mouthInterior: string;
  readonly teeth: string;
  readonly tongue: string;
  /** The brows: the hair colour, a touch darker. */
  readonly brow: string;
}

const LIP_TINT = new Color("#c4546a");
const MOUTH_LINE_TINT = new Color("#5b2230");
const BROW_SHADE = new Color("#1c140f");

function mix(base: string, tint: Color, amount: number): string {
  return `#${new Color(base).lerp(tint, amount).getHexString()}`;
}

/**
 * The face's colours for a skin and hair colour, so lips stay in tone on
 * every skin and brows match the hair.
 */
export function getFaceColors(skinColor: string, hairColor: string): FaceColors {
  return {
    lip: mix(skinColor, LIP_TINT, 0.42),
    mouthLine: mix(skinColor, MOUTH_LINE_TINT, 0.72),
    mouthInterior: "#4a1c26",
    teeth: "#f7f3ea",
    tongue: "#e07482",
    brow: mix(hairColor, BROW_SHADE, 0.35),
  };
}

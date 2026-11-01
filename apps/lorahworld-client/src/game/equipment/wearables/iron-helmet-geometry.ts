import type { HeadCovering } from "@/game/character/CharacterModel/hair-under-hat";

/**
 * The iron helmet, in head space (see `wizard-hat-geometry.ts`): a rounded
 * dome of plate over the cranium down to a riveted brow band just over the
 * brows (above `HEAD_FEATURES_TOP_Y`), four raised ribs meeting at a knob
 * on top, and a nose guard dropping from the band between the eyes.
 */
export const IRON_HELMET_DOME_RADIUS = 0.8 as const satisfies number;
export const IRON_HELMET_BAND_BOTTOM_Y = 0.36 as const satisfies number;
export const IRON_HELMET_BAND_HEIGHT = 0.1 as const satisfies number;
const PLATE_THICKNESS = 0.03 as const satisfies number;
export const IRON_HELMET_KNOB_RADIUS = 0.07 as const satisfies number;
export const IRON_HELMET_TOP_Y: number = IRON_HELMET_DOME_RADIUS + IRON_HELMET_KNOB_RADIUS;

/** The horizontal radius of the dome's outside at a height. */
export function ironHelmetDomeRadiusAt(y: number): number {
  return Math.sqrt(Math.max(0, IRON_HELMET_DOME_RADIUS ** 2 - y * y));
}

export const IRON_HELMET_COVERING: HeadCovering = {
  id: "iron_helmet",
  brimY: IRON_HELMET_BAND_BOTTOM_Y,
  topY: IRON_HELMET_DOME_RADIUS - PLATE_THICKNESS,
  innerRadius: (y: number): number => {
    const inner: number = IRON_HELMET_DOME_RADIUS - PLATE_THICKNESS;
    return Math.sqrt(Math.max(0, inner * inner - y * y));
  },
  tilt: 0,
};

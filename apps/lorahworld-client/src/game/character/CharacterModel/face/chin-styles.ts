import { validChinStyles, type ChinStyle } from "@lorahworld/common/player";
import type { Vec3 } from "./sdf";

/** A shape smoothly added to (or carved out of) the bottom of the face. */
export type ChinPrimitive =
  | {
      readonly kind: "ellipsoid";
      readonly center: Vec3;
      readonly radii: Vec3;
      /** Width of the blend into the jaw. */
      readonly blend: number;
    }
  | {
      readonly kind: "box";
      readonly center: Vec3;
      readonly halfSize: Vec3;
      readonly rounding: number;
      readonly blend: number;
    };

/**
 * How one chin style shapes the lower face, in head space (the cranium is a
 * sphere of radius 0.7 at the origin, +z is the face). The jaw narrows
 * below the cheekbones toward the chin, and the underside is cut by a jaw
 * line rising from the chin back to the neck.
 */
export interface ChinStyleDefinition {
  readonly id: ChinStyle;
  readonly label: string;
  readonly description: string;
  /** How much of the head's width the jaw loses by the bottom of the face. */
  readonly jawTaper: number;
  /**
   * How the jaw turns in: above 1 it stays wide and turns in late (a square
   * jaw), below 1 it tapers from the cheeks straight down (a pointed one).
   */
  readonly jawCurve: number;
  /** The lowest point of the chin (head space y), where the jaw line starts. */
  readonly chinY: number;
  /** Shapes added to the chin (its pad, a jutting knob, a broad block). */
  readonly add: readonly ChinPrimitive[];
  /** Shapes carved out of it (the cleft's groove). */
  readonly carve: readonly ChinPrimitive[];
}

// Every chin is soft: the jaw stays wide and full down to a low, rounded
// bottom, so the face reads as round and chubby-cheeked (the cute look),
// and the styles differ in how the bottom of that round face is finished.

const roundChin: ChinStyleDefinition = {
  id: "round",
  label: "Round",
  description: "A soft, round little chin under full cheeks.",
  jawTaper: 0.14,
  jawCurve: 2.4,
  chinY: -0.5,
  add: [
    { kind: "ellipsoid", center: [0, -0.4, 0.42], radii: [0.2, 0.12, 0.13], blend: 0.14 },
  ],
  carve: [],
};

const pointedChin: ChinStyleDefinition = {
  id: "pointed",
  label: "Pointed",
  description: "A heart-shaped face tapering to a soft point.",
  jawTaper: 0.34,
  jawCurve: 1.4,
  chinY: -0.55,
  add: [
    { kind: "ellipsoid", center: [0, -0.46, 0.4], radii: [0.11, 0.11, 0.12], blend: 0.14 },
  ],
  carve: [],
};

const squareChin: ChinStyleDefinition = {
  id: "square",
  label: "Square",
  description: "A broad, soft jaw with a wide, flat little chin.",
  jawTaper: 0.04,
  jawCurve: 3,
  chinY: -0.5,
  add: [
    {
      kind: "box",
      center: [0, -0.4, 0.36],
      halfSize: [0.24, 0.09, 0.14],
      rounding: 0.1,
      blend: 0.14,
    },
  ],
  carve: [],
};

const cleftChin: ChinStyleDefinition = {
  id: "cleft",
  label: "Cleft",
  description: "A round chin with a little dimple down its middle.",
  jawTaper: 0.16,
  jawCurve: 2.2,
  chinY: -0.51,
  add: [
    { kind: "ellipsoid", center: [0, -0.42, 0.42], radii: [0.21, 0.12, 0.13], blend: 0.14 },
  ],
  carve: [
    { kind: "ellipsoid", center: [0, -0.44, 0.565], radii: [0.02, 0.06, 0.04], blend: 0.04 },
  ],
};

const strongChin: ChinStyleDefinition = {
  id: "strong",
  label: "Strong",
  description: "A rounded chin that juts forward.",
  jawTaper: 0.14,
  jawCurve: 2.2,
  chinY: -0.54,
  add: [
    { kind: "ellipsoid", center: [0, -0.44, 0.46], radii: [0.19, 0.12, 0.14], blend: 0.12 },
  ],
  carve: [],
};

/**
 * Every chin style, keyed by the shared schema's ids; a new id in
 * `validChinStyles` is a type error here until it has a definition.
 */
export const CHIN_STYLE_REGISTRY: Readonly<Record<ChinStyle, ChinStyleDefinition>> = {
  round: roundChin,
  pointed: pointedChin,
  square: squareChin,
  cleft: cleftChin,
  strong: strongChin,
};

/** The styles in the schema's order (the editor's button order). */
export const CHIN_STYLES: readonly ChinStyleDefinition[] = validChinStyles.map(
  (id: ChinStyle): ChinStyleDefinition => CHIN_STYLE_REGISTRY[id],
);

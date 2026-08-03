import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import { shadeHexColor } from "./headshot-colors";
import {
  resolveHeadshotAppearance,
  type ResolvedHeadshotAppearance,
} from "./resolveHeadshotAppearance";

/** Edge length, in pixels, of a headshot rendered without an explicit size. */
export const DEFAULT_HEADSHOT_PIXEL_SIZE = 32 as const satisfies number;

export interface CharacterHeadshotPixels {
  /** Edge length in pixels; the headshot is always square. */
  readonly size: number;
  /**
   * Row-major grid of `size * size` lowercase `#rrggbb` colours, with `null`
   * wherever the headshot is transparent.
   */
  readonly pixels: readonly (string | null)[];
}

/** Colour of the glasses frames — deliberately not a customizable field. */
const GLASSES_COLOR = "#2b2b32" as const satisfies string;

// Layout, in a normalized [0, 1] square with y pointing down. Everything on
// the face is expressed relative to the head radius so head scaling moves the
// features with it.
const HEAD_CENTER_X = 0.5 as const satisfies number;
const HEAD_CENTER_Y = 0.42 as const satisfies number;
const HEAD_RADIUS = 0.28 as const satisfies number;

interface IHeadshotLayer {
  color: string;
  covers: (x: number, y: number) => boolean;
}

function insideEllipse(
  x: number,
  y: number,
  centerX: number,
  centerY: number,
  radiusX: number,
  radiusY: number,
): boolean {
  const dx: number = (x - centerX) / radiusX;
  const dy: number = (y - centerY) / radiusY;
  return dx * dx + dy * dy <= 1;
}

function insideCircle(
  x: number,
  y: number,
  centerX: number,
  centerY: number,
  radius: number,
): boolean {
  return insideEllipse(x, y, centerX, centerY, radius, radius);
}

/** Head, face and hair geometry for one resolved appearance. */
interface IHeadshotGeometry {
  centerX: number;
  centerY: number;
  radius: number;
  /** Hair covers the head down to this y; below it is bare face. */
  hairlineY: number;
  eyeY: number;
  eyeOffsetX: number;
  eyeRadius: number;
  /** One device pixel in normalized units, so thin details never vanish. */
  pixel: number;
}

function measure(
  appearance: ResolvedHeadshotAppearance,
  size: number,
): IHeadshotGeometry {
  const radius: number = HEAD_RADIUS * appearance.headScale;
  return {
    centerX: HEAD_CENTER_X,
    centerY: HEAD_CENTER_Y,
    radius,
    hairlineY: HEAD_CENTER_Y - radius * 0.42,
    eyeY: HEAD_CENTER_Y - radius * 0.1,
    eyeOffsetX: radius * 0.36,
    eyeRadius: radius * 0.22 * appearance.eyeSize,
    pixel: 1 / size,
  };
}

/** True for points inside the eye's silhouette for the character's eye type. */
function coversEye(
  appearance: ResolvedHeadshotAppearance,
  geometry: IHeadshotGeometry,
  x: number,
  y: number,
  eyeCenterX: number,
): boolean {
  const dx: number = x - eyeCenterX;
  const dy: number = y - geometry.eyeY;
  const radius: number = geometry.eyeRadius;

  switch (appearance.eyeType) {
    case "oval":
      return insideEllipse(x, y, eyeCenterX, geometry.eyeY, radius, radius * 0.7);
    case "star": {
      // An astroid: concave between the four points, so it reads as a star
      // even at a handful of pixels across.
      const nx: number = Math.abs(dx) / (radius * 1.35);
      const ny: number = Math.abs(dy) / (radius * 1.35);
      return Math.cbrt(nx * nx) + Math.cbrt(ny * ny) <= 1;
    }
    case "round":
    default:
      return insideCircle(x, y, eyeCenterX, geometry.eyeY, radius);
  }
}

/** The bowl-cut shell every non-bald style is built on, matching the 3D model. */
function coversHairCap(
  geometry: IHeadshotGeometry,
  x: number,
  y: number,
): boolean {
  return (
    y <= geometry.hairlineY &&
    insideCircle(x, y, geometry.centerX, geometry.centerY, geometry.radius * 1.06)
  );
}

/** Curl clumps bulging out of the cap, mirroring the 3D model's curly style. */
interface ICurlClump {
  x: number;
  y: number;
  radius: number;
}

function curlClumps(geometry: IHeadshotGeometry): readonly ICurlClump[] {
  const { centerX, centerY, radius } = geometry;
  const clumps: ICurlClump[] = [];
  const count: number = 7;

  for (let index = 0; index < count; index++) {
    // Walk the crown from one temple, over the top, to the other.
    const angle: number = Math.PI * (0.04 + (0.92 * index) / (count - 1));
    clumps.push({
      x: centerX + Math.cos(angle) * radius,
      // Screen y points down, the crown is up.
      y: centerY - Math.sin(angle) * radius,
      // Alternate the clump size so it doesn't read as a row of identical bumps.
      radius: radius * (index % 2 === 0 ? 0.26 : 0.21),
    });
  }

  return clumps;
}

function coversCurlyHair(
  geometry: IHeadshotGeometry,
  clumps: readonly ICurlClump[],
  x: number,
  y: number,
): boolean {
  if (coversHairCap(geometry, x, y)) {
    return true;
  }
  return clumps.some((clump: ICurlClump): boolean =>
    insideCircle(x, y, clump.x, clump.y, clump.radius),
  );
}

/** Spikes rise off the top of the cap in an alternating sawtooth. */
function coversSpikyHair(
  geometry: IHeadshotGeometry,
  x: number,
  y: number,
): boolean {
  if (coversHairCap(geometry, x, y)) {
    return true;
  }
  const dx: number = x - geometry.centerX;
  const spikeExtent: number = geometry.radius * 0.85;
  if (Math.abs(dx) > spikeExtent) {
    return false;
  }
  // Top of the cap directly above this column: spikes grow out of it.
  const capRadius: number = geometry.radius * 1.06;
  const capTopY: number =
    geometry.centerY - Math.sqrt(Math.max(0, capRadius * capRadius - dx * dx));

  const across: number = (dx + spikeExtent) / (2 * spikeExtent);
  const phase: number = across * 5;
  const triangle: number = 1 - Math.abs(2 * (phase - Math.floor(phase)) - 1);

  return y >= capTopY - geometry.radius * 0.5 * triangle && y <= capTopY;
}

/** Long hair and dreadlocks hang behind the head, over the shoulders. */
function backHairLayer(
  appearance: ResolvedHeadshotAppearance,
  geometry: IHeadshotGeometry,
): IHeadshotLayer | null {
  const { centerX, centerY, radius } = geometry;

  /**
   * Hair falls beside the face, never across the chin — without this the
   * hanging shapes close under the jaw and read as a beard.
   */
  const clearsTheChin = (x: number, y: number): boolean =>
    Math.abs(x - centerX) > radius * 0.62 || y < centerY + radius * 0.45;

  if (appearance.hairStyle === "long") {
    return {
      color: appearance.hairColor,
      covers: (x: number, y: number): boolean =>
        clearsTheChin(x, y) &&
        insideEllipse(x, y, centerX, centerY + radius * 0.4, radius * 1.22, radius * 1.55),
    };
  }

  if (appearance.hairStyle === "dreads") {
    const strandCenters: readonly number[] = [
      centerX - radius * 1.25,
      centerX - radius * 0.9,
      centerX + radius * 0.9,
      centerX + radius * 1.25,
    ];
    const halfWidth: number = radius * 0.15;
    const top: number = centerY - radius * 0.4;
    const bottom: number = centerY + radius * 1.4;
    return {
      color: appearance.hairColor,
      covers: (x: number, y: number): boolean =>
        y >= top &&
        y <= bottom &&
        clearsTheChin(x, y) &&
        strandCenters.some(
          (strandX: number): boolean => Math.abs(x - strandX) <= halfWidth,
        ),
    };
  }

  return null;
}

function frontHairLayer(
  appearance: ResolvedHeadshotAppearance,
  geometry: IHeadshotGeometry,
): IHeadshotLayer | null {
  if (appearance.hairStyle === "bald") {
    return null;
  }
  const clumps: readonly ICurlClump[] =
    appearance.hairStyle === "curly" ? curlClumps(geometry) : [];

  const covers: (x: number, y: number) => boolean =
    appearance.hairStyle === "curly"
      ? (x, y): boolean => coversCurlyHair(geometry, clumps, x, y)
      : appearance.hairStyle === "spiky"
        ? (x, y): boolean => coversSpikyHair(geometry, x, y)
        : (x, y): boolean => coversHairCap(geometry, x, y);

  return { color: appearance.hairColor, covers };
}

/** Frames drawn around each eye, plus the bridge between them. */
function glassesLayer(
  geometry: IHeadshotGeometry,
): IHeadshotLayer {
  const { centerX, eyeY, eyeOffsetX, eyeRadius, pixel } = geometry;
  const outerRadius: number = eyeRadius * 1.8;
  const thickness: number = Math.max(eyeRadius * 0.45, pixel);
  const innerRadius: number = outerRadius - thickness;

  return {
    color: GLASSES_COLOR,
    covers: (x: number, y: number): boolean => {
      for (const eyeCenterX of [centerX - eyeOffsetX, centerX + eyeOffsetX]) {
        const dx: number = x - eyeCenterX;
        const dy: number = y - eyeY;
        const distance: number = Math.sqrt(dx * dx + dy * dy);
        if (distance <= outerRadius && distance >= innerRadius) {
          return true;
        }
      }
      // Bridge: a bar spanning the gap between the two frames.
      return (
        Math.abs(y - eyeY) <= thickness / 2 &&
        Math.abs(x - centerX) <= eyeOffsetX - innerRadius
      );
    },
  };
}

/**
 * Paint the headshot layer by layer, back to front — each layer that covers a
 * pixel overwrites the ones beneath it.
 */
function buildLayers(
  appearance: ResolvedHeadshotAppearance,
  geometry: IHeadshotGeometry,
): readonly IHeadshotLayer[] {
  const { centerX, centerY, radius, eyeY, eyeOffsetX, eyeRadius, pixel } =
    geometry;
  const layers: IHeadshotLayer[] = [];

  // Neck, then the shirt over its base.
  const neckHalfWidth: number = radius * 0.32 * appearance.bodyScale;
  layers.push({
    color: shadeHexColor(appearance.skinColor, 0.88),
    covers: (x: number, y: number): boolean =>
      Math.abs(x - centerX) <= neckHalfWidth && y >= centerY,
  });
  layers.push({
    color: appearance.shirtColor,
    covers: (x: number, y: number): boolean =>
      insideEllipse(x, y, centerX, 1.12, 0.44 * appearance.bodyScale, 0.34),
  });

  const backHair: IHeadshotLayer | null = backHairLayer(appearance, geometry);
  if (backHair) {
    layers.push(backHair);
  }

  // Head.
  layers.push({
    color: appearance.skinColor,
    covers: (x: number, y: number): boolean =>
      insideCircle(x, y, centerX, centerY, radius),
  });

  // Mouth, shaded out of the skin colour.
  layers.push({
    color: shadeHexColor(appearance.skinColor, 0.6),
    covers: (x: number, y: number): boolean =>
      insideEllipse(
        x,
        y,
        centerX,
        centerY + radius * 0.5,
        radius * 0.26,
        Math.max(radius * 0.09, pixel * 0.75),
      ),
  });

  // Eyes, then pupils.
  const eyeCenters: readonly number[] = [
    centerX - eyeOffsetX,
    centerX + eyeOffsetX,
  ];
  layers.push({
    color: appearance.eyeColor,
    covers: (x: number, y: number): boolean =>
      eyeCenters.some((eyeCenterX: number): boolean =>
        coversEye(appearance, geometry, x, y, eyeCenterX),
      ),
  });
  layers.push({
    color: "#000000",
    covers: (x: number, y: number): boolean =>
      eyeCenters.some((eyeCenterX: number): boolean =>
        insideCircle(x, y, eyeCenterX, eyeY, eyeRadius * 0.5),
      ),
  });

  const frontHair: IHeadshotLayer | null = frontHairLayer(appearance, geometry);
  if (frontHair) {
    layers.push(frontHair);
  }

  if (appearance.hasGlasses) {
    layers.push(glassesLayer(geometry));
  }

  return layers;
}

/**
 * Rasterize a character's appearance into a small, deliberately chunky
 * head-and-shoulders portrait.
 *
 * Pure and DOM-free: the caller turns the grid into an image (see
 * {@link createCharacterHeadshotDataUrl}), which keeps this testable and lets
 * the same grid back a canvas, an `<img>`, or a snapshot test.
 */
export function buildCharacterHeadshotPixels(
  appearance: PlayerAppearanceDefinition,
  size: number = DEFAULT_HEADSHOT_PIXEL_SIZE,
): CharacterHeadshotPixels {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError(
      `Headshot size must be a positive integer number of pixels, got '${size}'!`,
    );
  }

  const resolved: ResolvedHeadshotAppearance =
    resolveHeadshotAppearance(appearance);
  const geometry: IHeadshotGeometry = measure(resolved, size);
  const layers: readonly IHeadshotLayer[] = buildLayers(resolved, geometry);

  const pixels: (string | null)[] = new Array<string | null>(size * size).fill(
    null,
  );
  for (let row = 0; row < size; row++) {
    // Sample at the centre of each pixel.
    const y: number = (row + 0.5) / size;
    for (let column = 0; column < size; column++) {
      const x: number = (column + 0.5) / size;
      let color: string | null = null;
      for (const layer of layers) {
        if (layer.covers(x, y)) {
          color = layer.color;
        }
      }
      pixels[row * size + column] = color;
    }
  }

  return { size, pixels };
}

export default buildCharacterHeadshotPixels;

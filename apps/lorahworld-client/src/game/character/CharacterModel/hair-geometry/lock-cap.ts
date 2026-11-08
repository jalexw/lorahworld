import type { BufferGeometry, Vector3 } from "three";
import type { Hairline, ShellRadius } from "./hairline";
import { degrees } from "./head-space";
import { CROWN_WHORL, type HairParting } from "./parting";
import {
  type HairLockCurtain,
  type HairLockPath,
  lockHangs,
  lockPoint,
  lockStart,
  lockThicknessAt,
  LOCK_MIN_RADIUS,
} from "./lock-path";
import { createHairRibbonGeometry, type HairRibbonSample } from "./ribbon";
import { lockNoise, lockShadeAlong, smoothRamp } from "./shade";
import { createLockUnderlayer } from "./lock-underlayer";
import { mergeHairParts } from "./merge";

export interface HairLockCapOptions {
  /** The outside of the hair over the scalp (what a shell's radius was). */
  readonly radius: ShellRadius;
  /** Where the locks end over the scalp, per azimuth. */
  readonly hairline: Hairline;
  /** Where they grow from (default: radiating from the crown). */
  readonly parting?: HairParting;
  /** Long hair: the locks round the sides and back keep falling. */
  readonly curtain?: HairLockCurtain;
  /** Locks per layer, round the whole head. */
  readonly locks?: number;
  /** Layers of locks, each lying on the one beneath, offset half a lock. */
  readonly layers?: number;
  /** How thick a lock is. */
  readonly thickness?: number;
  /** How far neighbouring locks overlap (1 = edge to edge). */
  readonly overlap?: number;
  /** Varies the locks' lengths, widths and shades between styles. */
  readonly seed?: number;
  /**
   * Hair drawn back rather than falling from a parting: the locks grow from
   * the hairline and run to the parting — a whorl where a ponytail or bun
   * is tied, or the back of the head for hair combed straight back — and
   * taper into it, so the face is framed by roots rather than tips.
   */
  readonly drawnBack?: boolean;
}

/** How far short of the hairline the under-layer stops, so the scalp shows between the locks' tips. */
const HAIRLINE_TIP_INSET: number = degrees(7);

/**
 * Ring spacing down a lock: closer over the curved scalp, further apart
 * down the long, gently curving lengths of a curtain.
 */
const SAMPLE_SPACING: number = 0.06;
const CURTAIN_SAMPLE_SPACING: number = 0.085;
const PHI_STEP: number = 0.004;

/**
 * Hair is drawn in soft, chunky clumps rather than fine strands (the
 * Animal Crossing / Pokémon look): a style's lock count is thinned by this
 * share, each lock widening to fill the gap, and thickened by
 * `LOCK_CHUNK_THICKNESS`.
 */
const LOCK_CHUNKINESS: number = 0.72;
const LOCK_CHUNK_THICKNESS: number = 1.12;
/**
 * The widest a lock is drawn over the scalp, and down a curtain of long
 * hair (narrower, so the locks falling beside the face never spill across
 * toward the eyes).
 */
const MAX_LOCK_WIDTH: number = 0.32;
const MAX_HANGING_LOCK_WIDTH: number = 0.26;

function arcLength(points: readonly Vector3[]): number {
  let length: number = 0;
  for (let index = 1; index < points.length; index++) {
    length += points[index]!.distanceTo(points[index - 1]!);
  }
  return length;
}

/** The `s` values a lock is sampled at (see `lockPoint`). */
function lockParameters(path: HairLockPath, phi: number, hangs: boolean): number[] {
  const start: number = lockStart(path, phi);
  const coarse = (from: number, span: number): Vector3[] =>
    Array.from({ length: 9 }, (_, index) => lockPoint(path, phi, from + (span * index) / 8));
  const scalpRings: number = Math.min(
    16,
    Math.max(4, Math.ceil(arcLength(coarse(start, 1 - start)) / SAMPLE_SPACING)),
  );
  const values: number[] = Array.from(
    { length: scalpRings + 1 },
    (_, index) => start + ((1 - start) * index) / scalpRings,
  );
  if (hangs) {
    const curtainRings: number = Math.min(24, Math.max(4, Math.ceil(arcLength(coarse(1, 1)) / CURTAIN_SAMPLE_SPACING)));
    for (let index = 1; index <= curtainRings; index++) {
      values.push(1 + index / curtainRings);
    }
  }
  return values;
}

/** Ease the corner where a hanging lock leaves the scalp, keeping it off the head. */
function smoothCentreLine(points: Vector3[]): void {
  for (let pass = 0; pass < 3; pass++) {
    const previous: Vector3[] = points.map((point) => point.clone());
    for (let index = 1; index < points.length - 1; index++) {
      points[index]!.copy(previous[index - 1]!)
        .add(previous[index + 1]!)
        .multiplyScalar(0.25)
        .addScaledVector(previous[index]!, 0.5);
    }
  }
  for (const point of points) {
    if (point.y > -0.45 && point.length() < LOCK_MIN_RADIUS) {
      point.setLength(LOCK_MIN_RADIUS);
    }
  }
}

/** How far a hanging lock wanders round the head as it falls (radians). */
const LOCK_WANDER: number = 0.045;
/** How far from its root a lock takes to rise out of the scalp to its full thickness. */
const ROOT_RISE_LENGTH: number = 0.16;

/** One lock's ribbon. */
function createLock(
  path: HairLockPath,
  phi: number,
  lockWidth: number,
  lift: number,
  drawnBack: boolean,
  noise: (channel: number) => number,
): BufferGeometry {
  const hangs: boolean = lockHangs(path, phi);
  const lengthScale: number = hangs ? 0.92 + 0.16 * noise(1) : 1;
  const widthScale: number = 0.92 + 0.16 * noise(2);
  const shadeScale: number = 0.97 + 0.05 * noise(3);
  // A short lock stops a hair short of the hairline or right on it, so the
  // tips make a soft, uneven edge (drawn-back hair keeps its hairline clean)
  const reach: number = hangs || drawnBack ? 1 : 0.98 + 0.02 * noise(5);
  // A hanging lock drifts a little to one side and back as it falls, so
  // the lengths cross each other instead of standing in rank like flutes
  const phase: number = noise(4) * Math.PI * 2;
  const phiAt = (s: number): number =>
    phi + LOCK_WANDER * smoothRamp(s, 1.05, 1.6) * Math.sin(phase + (s - 1) * Math.PI * 1.8);
  const parameters: number[] = lockParameters(path, phi, hangs);
  const points: Vector3[] = parameters.map((s) => lockPoint(path, phiAt(s), s, lift, lengthScale, reach));
  const widths: number[] = parameters.map((s) => {
    const ahead: Vector3 = lockPoint(path, phiAt(s) + PHI_STEP, s, lift, lengthScale, reach);
    const behind: Vector3 = lockPoint(path, phiAt(s) - PHI_STEP, s, lift, lengthScale, reach);
    return (ahead.distanceTo(behind) / (2 * PHI_STEP)) * lockWidth * widthScale;
  });
  const thicknesses: number[] = parameters.map((s, index) =>
    s > 1 ? path.thickness : lockThicknessAt(path, points[index]!.clone().normalize()),
  );
  if (hangs) {
    smoothCentreLine(points);
  } else if (drawnBack) {
    points.reverse();
    widths.reverse();
    thicknesses.reverse();
  }
  const lengths: number[] = [0];
  for (let index = 1; index < points.length; index++) {
    lengths.push(lengths[index - 1]! + points[index]!.distanceTo(points[index - 1]!));
  }
  const total: number = Math.max(1e-6, lengths[lengths.length - 1]!);
  const samples: HairRibbonSample[] = points.map((point, index) => {
    const t: number = lengths[index]! / total;
    // The root grows out of the scalp rather than standing on it (hair
    // drawn back from the hairline rises at once, edge to edge, for a
    // clean hairline)...
    const rise: number = smoothRamp(lengths[index]!, 0, drawnBack ? ROOT_RISE_LENGTH / 3 : ROOT_RISE_LENGTH);
    // ...and the tip tapers into a rounded end (see the ribbon's tip dome),
    // so a hairline, a fringe or the ends of long hair are an edge of soft,
    // round clumps rather than spikes
    const thin: number = 1 - 0.45 * smoothRamp(t, hangs ? 0.82 : 0.66, 1);
    const narrow: number = 1 - 0.5 * smoothRamp(t, hangs ? 0.8 : 0.6, 1);
    const thickness: number = thicknesses[index]!;
    const sink: number = thickness * 0.6 * (1 - rise);
    point.setLength(Math.max(0.701, point.length() - sink));
    return {
      point,
      outward: point.clone().setY(Math.max(0, point.y)),
      width: Math.min(hangs ? MAX_HANGING_LOCK_WIDTH : MAX_LOCK_WIDTH, Math.max(0.03, widths[index]!)) * ((drawnBack ? 0.85 : 0.45) + (drawnBack ? 0.15 : 0.55) * rise) * narrow,
      thickness: thickness * (0.3 + 0.7 * rise) * thin,
      // Where a cut thins toward stubble, the scalp shows through it
      shade: lockShadeAlong(t) * shadeScale * (0.72 + 0.28 * (thickness / path.thickness)),
    };
  });
  return createHairRibbonGeometry(samples);
}

/**
 * Hair as locks: layers of tapering locks growing from the parting (or a
 * whorl), lying over the scalp to the hairline — and for long hair on down
 * round the sides and back — over a shadowed under-layer. Where a shell is
 * one smooth helmet, this reads as hair: a parting, the grooves between
 * locks, roots darker than the lengths and a hairline and ends made of
 * tapering tips.
 */
export function createHairLockCapGeometry({
  radius,
  hairline,
  parting = CROWN_WHORL,
  curtain,
  locks = 40,
  layers = 2,
  thickness = 0.045,
  overlap = 1.6,
  seed = 1,
  drawnBack = false,
}: HairLockCapOptions): BufferGeometry {
  const path: HairLockPath = {
    radius,
    hairline,
    parting,
    thickness: thickness * LOCK_CHUNK_THICKNESS,
    curtain,
  };
  const lockCount: number = Math.max(8, Math.round(locks * LOCK_CHUNKINESS));
  const spacing: number = (Math.PI * 2) / lockCount;
  const parts: BufferGeometry[] = createLockUnderlayer(path, drawnBack ? 0 : HAIRLINE_TIP_INSET);
  for (let layer = 0; layer < layers; layer++) {
    for (let index = 0; index < lockCount; index++) {
      const lock: number = layer * lockCount + index;
      const noise = (channel: number): number => lockNoise(seed, lock, channel);
      const phi: number = -Math.PI + spacing * (index + 0.5 + layer / layers + 0.3 * (noise(0) - 0.5));
      parts.push(createLock(path, phi, spacing * overlap, layer * path.thickness * 0.35, drawnBack, noise));
    }
  }
  return mergeHairParts(parts);
}

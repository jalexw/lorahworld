// crack-textures.ts
//
// The Minecraft-style "destroy stage" overlays drawn on a block while a
// player is breaking it. Like every other texture there is no asset file:
// the cracks are a deterministic recipe — a handful of jagged fissures
// radiating from the face centre, each revealed a little further at every
// stage, with branches splitting off in the later stages — rendered into an
// RGBA image with a transparent background so it can be draped over any
// block face. Pure pixel maths (no DOM, no three.js), unit-tested in bun.

import { hashLatticePoint } from "@lorahworld/common/Terrain";
import { BLOCK_CRACK_STAGE_COUNT } from "@/stores/useBlockBreakingStore";
import { BLOCK_FACE_TEXTURE_SIZE, type IPixelImage, type RGBA } from "./pixel-textures";

/** Crack pixels: near-black, mostly opaque, so they read on light and dark blocks. */
export const CRACK_COLOR: RGBA = [18, 14, 12, 210];
/** The fringe pixels beside a crack: same hue, fainter, for a chipped look. */
export const CRACK_FRINGE_COLOR: RGBA = [18, 14, 12, 90];

const CRACK_SEED = 0xc4ac;
/** How many fissures leave the centre of the face. */
const FISSURE_COUNT = 6;
/** Pixels a fully revealed fissure spans, from the centre outward. */
const FISSURE_LENGTH = 9;
/** A branch splits off each fissure part-way along, once the break is half done. */
const BRANCH_LENGTH = 4;
const BRANCH_FORK_AT = 4;

type Pixel = readonly [x: number, y: number];

/** A deterministic roll in [0, 1) for the n-th decision of a crack. */
function roll(crack: number, n: number): number {
  return hashLatticePoint(CRACK_SEED, crack, n);
}

/**
 * A jagged walk of `length` pixels from `start` along `angle`: every step
 * veers off the heading by a fresh random amount (around the heading, not
 * accumulating, so the fissure stays a spoke that zig-zags rather than
 * curling up), clipped to the face.
 */
function walkCrack(
  crack: number,
  start: Pixel,
  angle: number,
  length: number,
  size: number,
): Pixel[] {
  const pixels: Pixel[] = [];
  let x = start[0];
  let y = start[1];
  for (let step = 0; step < length; step++) {
    const heading: number = angle + (roll(crack, step) - 0.5) * 1.4;
    x += Math.cos(heading);
    y += Math.sin(heading);
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= size || py >= size) {
      break;
    }
    const last = pixels[pixels.length - 1];
    if (!last || last[0] !== px || last[1] !== py) {
      pixels.push([px, py]);
    }
  }
  return pixels;
}

interface ICrackPath {
  pixels: Pixel[];
  /** Pixels along `pixels` (by index) where a branch forks off. */
  branch: Pixel[];
}

/** The full set of fissures for a face; stages reveal prefixes of these. */
function buildCrackPaths(size: number): ICrackPath[] {
  const centre: Pixel = [size / 2 - 0.5, size / 2 - 0.5];
  const paths: ICrackPath[] = [];
  for (let crack = 0; crack < FISSURE_COUNT; crack++) {
    // Spread the fissures around the compass, each nudged off its spoke
    const angle: number =
      (crack / FISSURE_COUNT) * Math.PI * 2 + (roll(crack, 100) - 0.5) * 0.9;
    const pixels: Pixel[] = walkCrack(crack, centre, angle, FISSURE_LENGTH, size);
    const forkFrom: Pixel | undefined = pixels[Math.min(BRANCH_FORK_AT, pixels.length - 1)];
    const branch: Pixel[] = forkFrom
      ? walkCrack(
          crack + FISSURE_COUNT,
          forkFrom,
          angle + (roll(crack, 200) < 0.5 ? 1 : -1) * 1.1,
          BRANCH_LENGTH,
          size,
        )
      : [];
    paths.push({ pixels, branch });
  }
  return paths;
}

let cachedPaths: { size: number; paths: ICrackPath[] } | null = null;

function crackPaths(size: number): ICrackPath[] {
  if (!cachedPaths || cachedPaths.size !== size) {
    cachedPaths = { size, paths: buildCrackPaths(size) };
  }
  return cachedPaths.paths;
}

/**
 * The crack overlay for one destroy stage (0 = first hairline …
 * BLOCK_CRACK_STAGE_COUNT - 1 = about to crumble): a transparent
 * `size`×`size` image with the fissures revealed to `(stage + 1) / stages`
 * of their length, branches forking off from the halfway stage, and a
 * faint chipped fringe hugging the cracks in the final stages. Later stages
 * are strict supersets of earlier ones, so the cracks only ever grow.
 */
export function renderCrackStageTexture(
  stage: number,
  size: number = BLOCK_FACE_TEXTURE_SIZE,
): IPixelImage {
  if (!Number.isInteger(stage) || stage < 0 || stage >= BLOCK_CRACK_STAGE_COUNT) {
    throw new RangeError(
      `Crack stage must be an integer in [0, ${BLOCK_CRACK_STAGE_COUNT})`,
    );
  }
  const data = new Uint8ClampedArray(size * size * 4);
  const reveal: number = (stage + 1) / BLOCK_CRACK_STAGE_COUNT;
  const paint = (pixel: Pixel, color: RGBA): void => {
    const offset = (pixel[1] * size + pixel[0]) * 4;
    // Cracks win over fringe: never fade a pixel that is already a crack
    if (data[offset + 3]! >= color[3]) {
      return;
    }
    data[offset] = color[0];
    data[offset + 1] = color[1];
    data[offset + 2] = color[2];
    data[offset + 3] = color[3];
  };
  const crackPixels: Pixel[] = [];
  for (const path of crackPaths(size)) {
    const shown: number = Math.ceil(path.pixels.length * reveal);
    crackPixels.push(...path.pixels.slice(0, shown));
    // Branches appear once the break is half done and grow to full length
    // over the remaining stages
    const branchReveal: number = Math.max(0, (reveal - 0.5) * 2);
    if (branchReveal > 0) {
      const branchShown: number = Math.ceil(path.branch.length * branchReveal);
      crackPixels.push(...path.branch.slice(0, branchShown));
    }
  }
  // A chipped fringe beside the cracks in the last few stages
  if (reveal >= 0.8) {
    for (const [x, y] of crackPixels) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const fx = x + dx;
        const fy = y + dy;
        if (fx >= 0 && fy >= 0 && fx < size && fy < size && roll(fx, fy) < 0.5) {
          paint([fx, fy], CRACK_FRINGE_COLOR);
        }
      }
    }
  }
  for (const pixel of crackPixels) {
    paint(pixel, CRACK_COLOR);
  }
  return { width: size, height: size, data };
}

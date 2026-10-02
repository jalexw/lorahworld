import { BufferAttribute, BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { conformToFace } from "./conform-to-face";
import type { FaceLayout } from "./face-layout";

/**
 * The rosy blush on a cute character's cheeks: a soft oval on each cheek,
 * just under and outside the eye, fading out to nothing at its edge. Its
 * strength is the appearance's `blush`, applied as the material's opacity
 * (see `Face`), so the geometry is the same for every blush and is built
 * once per face with the rest of the face model.
 */

/** The blush oval's half-width and half-height (head space). */
export const BLUSH_RADII = { x: 0.125, y: 0.092 } as const;
/** How far the blush floats off the skin (so it never z-fights it). */
export const BLUSH_LIFT: number = 0.006;
/** How far outside the eye's centre line, and below the eye, the blush sits. */
const BLUSH_OUTSET: number = 0.05;
const BLUSH_DROP: number = 0.075;
/** Where the blush starts fading, as a share of its radius. */
const BLUSH_SOLID_SHARE: number = 0.45;
const RINGS: number = 6;
const SEGMENTS: number = 28;

function smoothstep(from: number, to: number, value: number): number {
  const t: number = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** How opaque the blush is a share `r` of the way from its centre to its edge. */
export function blushFalloff(r: number): number {
  return 1 - smoothstep(BLUSH_SOLID_SHARE, 1, r);
}

/**
 * One flat blush oval in the face's plane, centred on the origin and
 * standing `BLUSH_LIFT` off the skin, with a white RGBA vertex colour whose
 * alpha fades from the solid middle to the edge.
 */
export function createBlushDiscGeometry(): BufferGeometry {
  const positions: number[] = [0, 0, BLUSH_LIFT];
  const colors: number[] = [1, 1, 1, blushFalloff(0)];
  const indices: number[] = [];
  for (let ring = 1; ring <= RINGS; ring++) {
    const r: number = ring / RINGS;
    for (let segment = 0; segment < SEGMENTS; segment++) {
      const angle: number = (segment / SEGMENTS) * Math.PI * 2;
      positions.push(
        Math.cos(angle) * BLUSH_RADII.x * r,
        Math.sin(angle) * BLUSH_RADII.y * r,
        BLUSH_LIFT,
      );
      colors.push(1, 1, 1, blushFalloff(r));
    }
  }
  const ringStart = (ring: number): number => (ring === 0 ? 0 : 1 + (ring - 1) * SEGMENTS);
  for (let segment = 0; segment < SEGMENTS; segment++) {
    const next: number = (segment + 1) % SEGMENTS;
    indices.push(0, ringStart(1) + segment, ringStart(1) + next);
  }
  for (let ring = 1; ring < RINGS; ring++) {
    for (let segment = 0; segment < SEGMENTS; segment++) {
      const next: number = (segment + 1) % SEGMENTS;
      const a: number = ringStart(ring) + segment;
      const b: number = ringStart(ring) + next;
      const c: number = ringStart(ring + 1) + segment;
      const d: number = ringStart(ring + 1) + next;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 4));
  geometry.setIndex(indices);
  return geometry;
}

/** The centre of the right cheek's blush (the left one mirrors it). */
export function getBlushCenter(layout: FaceLayout): readonly [number, number] {
  return [layout.eyeSocketX + BLUSH_OUTSET, layout.eyeSocketY - layout.eyeReach - BLUSH_DROP];
}

/** Both cheeks' blush, wrapped onto the face. */
export function createBlushGeometry(layout: FaceLayout): BufferGeometry {
  const [x, y] = getBlushCenter(layout);
  const right = conformToFace(createBlushDiscGeometry(), x, y, layout.surfaceZ);
  const left = conformToFace(createBlushDiscGeometry(), -x, y, layout.surfaceZ);
  const merged = mergeGeometries([right, left], false);
  right.dispose();
  left.dispose();
  if (!merged) {
    throw new Error("Failed to merge the blush!");
  }
  return merged;
}

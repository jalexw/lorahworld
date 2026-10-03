import { type BufferGeometry, Shape, ShapeGeometry } from "three";
import type { FaceColors } from "./face-colors";
import type { Vec3 } from "./sdf";
import { createTaperedTubeGeometry } from "./tube-geometry";

/**
 * The pieces mouths are drawn from: lines bent by the smile, tapering
 * tubes for lips, and the inside, teeth and lips of an open mouth.
 */

/** Which of the face's colours a mouth part is drawn in. */
export type MouthPartColor = keyof Pick<
  FaceColors,
  "lip" | "mouthLine" | "mouthInterior" | "teeth" | "tongue"
>;

/**
 * One part of a mouth, in *mouth space*: around the mouth's centre on the
 * face's plane, x across, y up and z standing off the skin (see
 * `conform-to-face.ts`, which wraps it onto the face).
 */
export interface MouthPart {
  readonly color: MouthPartColor;
  readonly geometry: BufferGeometry;
}

const LINE_SAMPLES: number = 9;

/**
 * The mouth's line across `width`: `lift(t)` raises it at `t` in [0, 1]
 * from the left corner to the right.
 */
export function mouthLine(width: number, lift: (t: number) => number, z: number): Vec3[] {
  const points: Vec3[] = [];
  for (let index = 0; index < LINE_SAMPLES; index++) {
    const t: number = index / (LINE_SAMPLES - 1);
    points.push([(t - 0.5) * width, lift(t), z]);
  }
  return points;
}

/** A smile curving the corners up (or a frown down) about a still centre. */
export function smileLift(smile: number, amount: number = 0.045): (t: number) => number {
  return (t: number): number => {
    const u: number = 2 * t - 1;
    return smile * amount * (u * u - 0.3);
  };
}

/** A line tapering from `middle` thick at its centre to `end` at its corners. */
export function taper(middle: number, end: number): (t: number) => number {
  return (t: number): number => end + (middle - end) * Math.sin(Math.PI * t);
}

export function tube(points: Vec3[], radius: (t: number) => number, flatten: number): BufferGeometry {
  return createTaperedTubeGeometry(points, { radius, flatten, lengthSegments: 20, radialSegments: 8 });
}

/** A closed mouth: the line between the lips and the swell of the lower lip. */
export function closedLips(width: number, lift: (t: number) => number): MouthPart[] {
  const lower = (t: number): number => lift(0.2 + 0.6 * t) - 0.02;
  return [
    { color: "mouthLine", geometry: tube(mouthLine(width, lift, 0.004), taper(0.014, 0.007), 0.6) },
    {
      color: "lip",
      geometry: tube(mouthLine(width * 0.55, lower, 0.002), taper(0.015, 0.006), 0.55),
    },
  ];
}

/**
 * An open mouth between `top(t)` and `bottom(t)` across `width`: the dark
 * inside, and a lip line round the top and bottom edges.
 */
export function openMouth(
  width: number,
  top: (t: number) => number,
  bottom: (t: number) => number,
  teeth: boolean,
): MouthPart[] {
  const outline = new Shape();
  const samples: number = 16;
  for (let index = 0; index <= samples; index++) {
    const t: number = index / samples;
    const x: number = (t - 0.5) * width;
    if (index === 0) {
      outline.moveTo(x, top(t));
    } else {
      outline.lineTo(x, top(t));
    }
  }
  for (let index = samples - 1; index > 0; index--) {
    const t: number = index / samples;
    outline.lineTo((t - 0.5) * width, bottom(t));
  }
  outline.closePath();
  const parts: MouthPart[] = [
    { color: "mouthInterior", geometry: new ShapeGeometry(outline, 2).translate(0, 0, 0.002) },
    { color: "lip", geometry: tube(mouthLine(width, top, 0.004), taper(0.012, 0.006), 0.6) },
    { color: "lip", geometry: tube(mouthLine(width, bottom, 0.004), taper(0.014, 0.006), 0.6) },
  ];
  if (teeth) {
    const teethShape = new Shape();
    const from: number = 0.14;
    const to: number = 0.86;
    for (let index = 0; index <= samples; index++) {
      const t: number = from + ((to - from) * index) / samples;
      const x: number = (t - 0.5) * width;
      const y: number = top(t) - 0.004;
      if (index === 0) {
        teethShape.moveTo(x, y);
      } else {
        teethShape.lineTo(x, y);
      }
    }
    for (let index = samples; index >= 0; index--) {
      const t: number = from + ((to - from) * index) / samples;
      const depth: number = Math.min(0.026, (top(t) - bottom(t)) * 0.45);
      teethShape.lineTo((t - 0.5) * width, top(t) - 0.004 - depth);
    }
    teethShape.closePath();
    parts.push({
      color: "teeth",
      geometry: new ShapeGeometry(teethShape, 2).translate(0, 0, 0.004),
    });
  }
  return parts;
}

/** The depth of an open grin at `t`: deepest in the middle, closing at the corners. */
export function grinBottom(top: (t: number) => number, depth: number): (t: number) => number {
  return (t: number): number => top(t) - depth * Math.pow(Math.sin(Math.PI * t), 0.85);
}

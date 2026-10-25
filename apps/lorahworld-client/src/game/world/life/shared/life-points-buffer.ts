// life-points-buffer.ts
//
// The geometry behind every point-sprite effect of the ambient life
// (fireflies, embers, smoke, dust): fixed-size typed arrays of position,
// colour-with-alpha and size, written in place each frame and uploaded
// only as far as the points drawn. Allocates once, never per frame.

import { BufferAttribute, BufferGeometry, DynamicDrawUsage } from "three";

export interface ILifePointsBuffer {
  readonly capacity: number;
  readonly geometry: BufferGeometry;
  /** xyz per point, world units. */
  readonly position: Float32Array;
  /** Linear rgb plus alpha per point. */
  readonly color: Float32Array;
  /** Size per point, world units across. */
  readonly size: Float32Array;
}

/** The attribute names the points shader reads (see `life-points-material.ts`). */
export const LIFE_POINT_COLOR_ATTRIBUTE = "lifeColor" as const satisfies string;
export const LIFE_POINT_SIZE_ATTRIBUTE = "lifeSize" as const satisfies string;
const ATTRIBUTE_NAMES: readonly string[] = ["position", LIFE_POINT_COLOR_ATTRIBUTE, LIFE_POINT_SIZE_ATTRIBUTE];

function dynamicAttribute(array: Float32Array, item_size: number): BufferAttribute {
  const attribute = new BufferAttribute(array, item_size);
  attribute.setUsage(DynamicDrawUsage);
  return attribute;
}

export function createLifePointsBuffer(capacity: number): ILifePointsBuffer {
  const position = new Float32Array(capacity * 3);
  const color = new Float32Array(capacity * 4);
  const size = new Float32Array(capacity);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", dynamicAttribute(position, 3));
  geometry.setAttribute(LIFE_POINT_COLOR_ATTRIBUTE, dynamicAttribute(color, 4));
  geometry.setAttribute(LIFE_POINT_SIZE_ATTRIBUTE, dynamicAttribute(size, 1));
  geometry.setDrawRange(0, 0);
  return { capacity, geometry, position, color, size };
}

/** Write point `index` (ignored past the capacity). */
export function writeLifePoint(
  buffer: ILifePointsBuffer,
  index: number,
  x: number,
  y: number,
  z: number,
  r: number,
  g: number,
  b: number,
  alpha: number,
  size: number,
): void {
  if (index < 0 || index >= buffer.capacity) {
    return;
  }
  const p: number = index * 3;
  buffer.position[p] = x;
  buffer.position[p + 1] = y;
  buffer.position[p + 2] = z;
  const c: number = index * 4;
  buffer.color[c] = r;
  buffer.color[c + 1] = g;
  buffer.color[c + 2] = b;
  buffer.color[c + 3] = alpha;
  buffer.size[index] = size;
}

/** Draw the first `count` points, uploading only those. */
export function commitLifePoints(buffer: ILifePointsBuffer, count: number): void {
  const drawn: number = Math.max(0, Math.min(count, buffer.capacity));
  buffer.geometry.setDrawRange(0, drawn);
  if (drawn === 0) {
    return;
  }
  for (let i = 0; i < ATTRIBUTE_NAMES.length; i++) {
    const attribute = buffer.geometry.getAttribute(ATTRIBUTE_NAMES[i]!) as BufferAttribute;
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, drawn * attribute.itemSize);
    attribute.needsUpdate = true;
  }
}

// cell-box-faces.ts
//
// Builds block shapes out of axis-aligned boxes whose faces are textured
// *in cell space*: every face takes its texture coordinates from where it
// lies in the block's cell, projected the way three.js's BoxGeometry maps
// the faces of a unit cube. A face half a block tall therefore shows half a
// block face of texture — the same bricks, in the same courses, that a full
// cube beside it shows — instead of the whole texture squashed into it, and
// neighbouring pieces continue each other's pattern. The textures repeat,
// so a face anywhere in the cell samples the right part of the tile.
//
// Only the faces asked for are emitted, so a shape built of several boxes
// (a stair's tread and step) leaves out the faces buried inside it. Shapes
// stand on the cell floor: x and z in [-0.5, 0.5], y from 0 up.

import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";

export const BOX_FACES = ["+x", "-x", "+y", "-y", "+z", "-z"] as const;
export type BoxFace = (typeof BOX_FACES)[number];

export type Vec3 = readonly [number, number, number];

/** Outward normal of each box face. */
const FACE_NORMALS: Record<BoxFace, Vec3> = {
  "+x": [1, 0, 0],
  "-x": [-1, 0, 0],
  "+y": [0, 1, 0],
  "-y": [0, -1, 0],
  "+z": [0, 0, 1],
  "-z": [0, 0, -1],
};

/**
 * Texture coordinates of a point on a face of a standing shape, matching
 * BoxGeometry's mapping of a unit cube whose floor is at y = 0: on the
 * sides v rises with y; u runs left to right as seen from outside.
 */
export function cellFaceUv(face: BoxFace, [x, y, z]: Vec3): [u: number, v: number] {
  switch (face) {
    case "+x":
      return [0.5 - z, y];
    case "-x":
      return [z + 0.5, y];
    case "+z":
      return [x + 0.5, y];
    case "-z":
      return [0.5 - x, y];
    case "+y":
      return [x + 0.5, 0.5 - z];
    case "-y":
      return [x + 0.5, z + 0.5];
  }
}

/** The four corners of a box face, in order around it. */
function faceCorners(face: BoxFace, min: Vec3, max: Vec3): Vec3[] {
  const axis: number = face[1] === "x" ? 0 : face[1] === "y" ? 1 : 2;
  const fixed: number = face[0] === "+" ? max[axis]! : min[axis]!;
  const [a, b] = [0, 1, 2].filter((i) => i !== axis) as [number, number];
  const corner = (ua: number, ub: number): Vec3 => {
    const point: [number, number, number] = [0, 0, 0];
    point[axis] = fixed;
    point[a] = ua;
    point[b] = ub;
    return point;
  };
  return [
    corner(min[a]!, min[b]!),
    corner(max[a]!, min[b]!),
    corner(max[a]!, max[b]!),
    corner(min[a]!, max[b]!),
  ];
}

/** Accumulates box faces into one non-indexed geometry. */
export class CellBoxBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];

  /** Adds the listed faces of the box from `min` to `max` (all six by default). */
  box(min: Vec3, max: Vec3, faces: readonly BoxFace[] = BOX_FACES): this {
    for (const face of faces) {
      const normal: Vec3 = FACE_NORMALS[face];
      let [c0, c1, c2, c3] = faceCorners(face, min, max) as [Vec3, Vec3, Vec3, Vec3];
      // Wind counter-clockwise seen from outside, so the face is front-facing
      const winding = new Vector3(c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]).cross(
        new Vector3(c2[0] - c0[0], c2[1] - c0[1], c2[2] - c0[2]),
      );
      if (winding.dot(new Vector3(...normal)) < 0) {
        [c1, c3] = [c3, c1];
      }
      for (const corner of [c0, c1, c2, c0, c2, c3]) {
        this.positions.push(...corner);
        this.normals.push(...normal);
        this.uvs.push(...cellFaceUv(face, corner));
      }
    }
    return this;
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(this.uvs, 2));
    geometry.computeBoundingSphere();
    return geometry;
  }
}

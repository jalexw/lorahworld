import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from "three";
import type { SkirtProfile } from "./skirt-profile";
import { createLoftFabricUVs } from "@/game/equipment/fabric/fabric-uv";
import { torsoSectionPoint } from "./torso-geometry";

/** Vertices round a skirt (a multiple of four, so a pleat's crease and fold each land on one). */
export const SKIRT_AROUND: number = 48;
/** How thick the cloth is drawn: its inside stands this far in from its outside. */
export const SKIRT_THICKNESS: number = 0.014;

export interface SkirtShellOptions {
  /** The shell's bottom and top heights. */
  readonly fromY: number;
  readonly toY: number;
  /** Rings from bottom to top. */
  readonly rows: number;
  /** How far outside the skirt's surface the shell sits (a trim band over it). */
  readonly offset?: number;
  /**
   * Close the shell into cloth this thick: an inside facing the legs, a lip
   * round the hem and the outside — so the skirt is solid from below
   * without a double-sided material. Omitted, only the outside is built.
   */
  readonly thickness?: number;
}

/**
 * A shell over the skirt's profile, lofted through its cross sections with
 * the ripples pressed in. The seam runs down the back. Rows run (when
 * closed) down the inside from the top to the hem and back up the outside,
 * so every face looks away from the cloth; each row is `SKIRT_AROUND + 1`
 * vertices at one height, which the skirt's pose relies on. A print's
 * texture coordinates run round each ring by arc length and down the cloth
 * by its length from the top (measured down the front), so a print keeps
 * its size as an A-line or a tutu widens. The bounding
 * sphere is centred on the hip joints, which the pose rotates the cloth
 * about, so it holds however the skirt swings.
 */
export function createSkirtShellGeometry(
  profile: SkirtProfile,
  options: SkirtShellOptions,
): BufferGeometry {
  const { fromY, toY, rows } = options;
  const offset: number = options.offset ?? 0;
  const heights: number[] = [];
  for (let row = 0; row <= rows; row++) {
    heights.push(fromY + ((toY - fromY) * row) / rows);
  }
  // [height, inset] per row: the inside top to bottom, then the outside bottom to top
  const layout: [number, number][] = [];
  if (options.thickness !== undefined) {
    for (const y of [...heights].reverse()) {
      layout.push([y, options.thickness]);
    }
  }
  for (const y of heights) {
    layout.push([y, 0]);
  }

  const positions: number[] = [];
  const indices: number[] = [];
  let radius: number = 0;
  for (const [y, inset] of layout) {
    const ring = profile.ringAt(y);
    for (let step = 0; step <= SKIRT_AROUND; step++) {
      const angle: number = Math.PI + (step / SKIRT_AROUND) * Math.PI * 2;
      const inflate: number = offset + profile.ripple(angle, y) - inset;
      const [x, z] = torsoSectionPoint(ring, angle, inflate);
      positions.push(x, y, z);
      radius = Math.max(radius, Math.hypot(x, y, z));
    }
  }
  // How far down the cloth each height is, from the top, along the front
  const slant = new Map<number, number>();
  let fallen: number = 0;
  let previous: [number, number] | null = null;
  for (const y of [...heights].reverse()) {
    const [, z] = torsoSectionPoint(profile.ringAt(y), 0, offset + profile.ripple(0, y));
    if (previous) {
      fallen += Math.hypot(previous[0] - y, previous[1] - z);
    }
    slant.set(y, fallen);
    previous = [y, z];
  }
  const columns: number = SKIRT_AROUND + 1;
  for (let row = 0; row < layout.length - 1; row++) {
    for (let step = 0; step < SKIRT_AROUND; step++) {
      const a: number = row * columns + step;
      const b: number = a + columns;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute(
    "uv",
    new BufferAttribute(
      createLoftFabricUVs(positions, columns, SKIRT_AROUND / 2, (row) => toY - slant.get(layout[row]![0])!),
      2,
    ),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.boundingSphere = new Sphere(new Vector3(0, 0, 0), radius);
  return geometry;
}

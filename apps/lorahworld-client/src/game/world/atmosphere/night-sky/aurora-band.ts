// aurora-band.ts
//
// The strip of sky the aurora hangs in: a band of the sky sphere low over
// the northern horizon (-z), spanning `AURORA_AZIMUTH_SPAN` either side of
// due north and climbing from just above the skyline to
// `AURORA_MAX_ELEVATION`. Its uv runs west to east (u) and up the sky (v),
// which is what the aurora shader draws its curtains in. Pure.

import { BufferAttribute, BufferGeometry } from "three";

/** How far the band reaches round the horizon, in radians (centred on north). */
export const AURORA_AZIMUTH_SPAN: number = (160 * Math.PI) / 180;
/** The elevations the band spans, in radians. */
export const AURORA_MIN_ELEVATION: number = (1 * Math.PI) / 180;
export const AURORA_MAX_ELEVATION: number = (50 * Math.PI) / 180;
/** How finely the band is cut into quads round the horizon and up the sky. */
export const AURORA_SEGMENTS_ROUND = 40 as const satisfies number;
export const AURORA_SEGMENTS_UP = 8 as const satisfies number;

/** The unit direction at a point of the band (u west → east, v horizon → top). */
export function getAuroraBandDirection(u: number, v: number): [number, number, number] {
  const azimuth: number = (u - 0.5) * AURORA_AZIMUTH_SPAN;
  const elevation: number = AURORA_MIN_ELEVATION + (AURORA_MAX_ELEVATION - AURORA_MIN_ELEVATION) * v;
  const across: number = Math.cos(elevation);
  return [across * Math.sin(azimuth), Math.sin(elevation), -across * Math.cos(azimuth)];
}

/** The band as geometry on the unit sphere (the mesh is scaled to the sky). */
export function createAuroraBandGeometry(): BufferGeometry {
  const columns: number = AURORA_SEGMENTS_ROUND + 1;
  const rows: number = AURORA_SEGMENTS_UP + 1;
  const positions = new Float32Array(columns * rows * 3);
  const uvs = new Float32Array(columns * rows * 2);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const vertex: number = row * columns + column;
      const u: number = column / AURORA_SEGMENTS_ROUND;
      const v: number = row / AURORA_SEGMENTS_UP;
      positions.set(getAuroraBandDirection(u, v), vertex * 3);
      uvs.set([u, v], vertex * 2);
    }
  }
  const index = new Uint16Array(AURORA_SEGMENTS_ROUND * AURORA_SEGMENTS_UP * 6);
  let i: number = 0;
  for (let row = 0; row < AURORA_SEGMENTS_UP; row++) {
    for (let column = 0; column < AURORA_SEGMENTS_ROUND; column++) {
      const a: number = row * columns + column;
      const b: number = a + 1;
      const c: number = a + columns;
      const d: number = c + 1;
      index.set([a, b, c, c, b, d], i);
      i += 6;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}

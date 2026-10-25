// lightning-bolt-geometry.ts
//
// A lightning bolt's mesh: one flat quad per segment of its shape
// (`lightning-bolt-shape.ts`), as wide as the bolt is thick and stretched a
// little past each end so the kinks join up. Each vertex carries which edge
// of its quad it is on (`aAcross`, -1 or 1 — the shader draws a hot core
// down the middle and a glow out to the edges) and how bright it is
// (`aWeight`: the fork's dimming, and the fade at the foot of the bolt,
// which sinks into the haze of the horizon). The buffers are allocated once
// per bolt slot, for the largest bolt, and rewritten when a new strike takes
// the slot — nothing is allocated per frame.

import { BufferAttribute, BufferGeometry } from "three";
import { MAX_LIGHTNING_BOLT_SEGMENTS, type ILightningBoltSegment } from "./lightning-bolt-shape";

/** The share of the bolt's height, from its foot, that fades in. */
export const LIGHTNING_FOOT_FADE = 0.12 as const satisfies number;

/** A bolt slot's geometry, with room for the largest bolt and nothing drawn yet. */
export function createLightningBoltGeometry(max_segments: number = MAX_LIGHTNING_BOLT_SEGMENTS): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(max_segments * 4 * 3), 3));
  geometry.setAttribute("aAcross", new BufferAttribute(new Float32Array(max_segments * 4), 1));
  geometry.setAttribute("aWeight", new BufferAttribute(new Float32Array(max_segments * 4), 1));
  const index = new Uint16Array(max_segments * 6);
  for (let s = 0; s < max_segments; s++) {
    const v: number = s * 4;
    index.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], s * 6);
  }
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.setDrawRange(0, 0);
  return geometry;
}

function footFade(y: number, height: number): number {
  const t: number = Math.min(1, Math.max(0, y / Math.max(1e-6, height * LIGHTNING_FOOT_FADE)));
  return t * t * (3 - 2 * t);
}

/**
 * Write a bolt's segments into a slot's geometry: quads `width` wide (times
 * each segment's own width), for a bolt `height` tall. Returns the number of
 * segments written (the rest of the slot is left undrawn).
 */
export function writeLightningBoltGeometry(
  geometry: BufferGeometry,
  segments: readonly ILightningBoltSegment[],
  width: number,
  height: number,
): number {
  const position = geometry.getAttribute("position") as BufferAttribute;
  const across = geometry.getAttribute("aAcross") as BufferAttribute;
  const weight = geometry.getAttribute("aWeight") as BufferAttribute;
  const capacity: number = across.count / 4;
  const count: number = Math.min(segments.length, capacity);
  const p = position.array as Float32Array;
  const a = across.array as Float32Array;
  const w = weight.array as Float32Array;
  for (let s = 0; s < count; s++) {
    const segment = segments[s]!;
    const dx: number = segment.x1 - segment.x0;
    const dy: number = segment.y1 - segment.y0;
    const length: number = Math.hypot(dx, dy) || 1;
    const half: number = (width * segment.width) / 2;
    // Unit direction, its perpendicular, and the overlap past each end
    const ux: number = dx / length;
    const uy: number = dy / length;
    const nx: number = -uy * half;
    const ny: number = ux * half;
    const ex: number = ux * half * 0.5;
    const ey: number = uy * half * 0.5;
    const ends: readonly [number, number, number, number] = [
      segment.x0 - ex,
      segment.y0 - ey,
      segment.x1 + ex,
      segment.y1 + ey,
    ];
    for (let corner = 0; corner < 4; corner++) {
      const atEnd: boolean = corner >= 2;
      const side: number = corner % 2 === 0 ? 1 : -1;
      const x: number = (atEnd ? ends[2] : ends[0]) + nx * side;
      const y: number = (atEnd ? ends[3] : ends[1]) + ny * side;
      const v: number = s * 4 + corner;
      p[v * 3] = x;
      p[v * 3 + 1] = y;
      p[v * 3 + 2] = 0;
      a[v] = side;
      w[v] = segment.weight * footFade(atEnd ? segment.y1 : segment.y0, height);
    }
  }
  position.needsUpdate = true;
  across.needsUpdate = true;
  weight.needsUpdate = true;
  geometry.setDrawRange(0, count * 6);
  return count;
}

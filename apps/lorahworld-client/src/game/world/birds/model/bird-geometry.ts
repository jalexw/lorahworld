// bird-geometry.ts
//
// A bird kind's model, built from its look (`bird-kinds/`): the body — an
// egg of a body with a pale belly, a round head and a beak (a bat's furry
// body, big head and ears instead), and a tail (square, fanned, or forked
// into a swallow's streamers) — and its two wings, each a tapering,
// swept-back slab hinged at the shoulder, with darker tips. Low-poly and
// vertex-coloured, at the kind's real size: one InstancedMesh of bodies
// and one of each wing per kind, the wings turned at the shoulder per
// instance to beat (`render/bird-instances.ts`). The body points along +z
// (the heading), +y up; the right-hand wing (as built) spans +x.

import { BoxGeometry, BufferGeometry, ConeGeometry, SphereGeometry } from "three";
import type { IBirdLook } from "../bird-kinds";
import { mergedParts, mirroredX, paintFaces, prepared } from "./bird-geometry-parts";

export interface IBirdModel {
  readonly body: BufferGeometry;
  /** The wing spanning +x from its hinge at the origin, and its mirror spanning -x. */
  readonly wing_right: BufferGeometry;
  readonly wing_left: BufferGeometry;
  /** Where the +x wing's hinge sits on the body (the -x wing's is mirrored). */
  readonly hinge: readonly [number, number, number];
}

/** Half-extents of the body's egg, as shares of the body's length. */
function bodyHalfExtents(look: IBirdLook): readonly [number, number, number] {
  const l: number = look.body_length;
  return look.silhouette === "bat" ? [l * 0.3, l * 0.3, l * 0.5] : [l * 0.2, l * 0.22, l * 0.5];
}

function createTail(look: IBirdLook, half_length: number): BufferGeometry[] {
  const l: number = look.body_length;
  if (look.tail_length <= 0) {
    return [];
  }
  if (look.tail_fork > 0) {
    // Two streamers splaying out from under the rump
    return [1, -1].map((side) => {
      const streamer = prepared(new BoxGeometry(l * 0.06, l * 0.02, look.tail_length + look.tail_fork));
      streamer.translate(0, 0, -(look.tail_length + look.tail_fork) / 2);
      streamer.rotateY(side * 0.22);
      streamer.translate(0, 0, -half_length * 0.85);
      return paintFaces(streamer, () => look.tail);
    });
  }
  // A fan, wider at its end
  const tail = prepared(new BoxGeometry(l * 0.24, l * 0.025, look.tail_length));
  const position = tail.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    if (position.getZ(i) < 0) {
      position.setX(i, position.getX(i) * 1.35);
    }
  }
  tail.translate(0, 0, -half_length * 0.9 - look.tail_length / 2);
  return [paintFaces(tail, () => look.tail)];
}

function createBody(look: IBirdLook): BufferGeometry {
  const l: number = look.body_length;
  const [w, h, half_length] = bodyHalfExtents(look);
  const bat: boolean = look.silhouette === "bat";
  const body = prepared(new SphereGeometry(1, 8, 6));
  body.scale(w, h, half_length);
  const parts: BufferGeometry[] = [paintFaces(body, (_x, y) => (y < -h * 0.25 ? look.belly : look.body))];
  const head_radius: number = l * (bat ? 0.22 : 0.16);
  const head_y: number = h * (bat ? 0.3 : 0.5);
  const head_z: number = half_length * (bat ? 0.85 : 0.8);
  const head = prepared(new SphereGeometry(head_radius, 7, 5));
  head.translate(0, head_y, head_z);
  parts.push(paintFaces(head, () => look.head));
  if (bat) {
    // Ears pricked up on the head
    for (const side of [1, -1]) {
      const ear = prepared(new ConeGeometry(l * 0.06, l * 0.16, 4));
      ear.translate(side * l * 0.09, head_y + head_radius * 0.9, head_z);
      parts.push(paintFaces(ear, () => look.beak));
    }
  } else {
    const beak_length: number = l * 0.15;
    const beak = prepared(new ConeGeometry(l * 0.045, beak_length, 4));
    beak.rotateX(Math.PI / 2);
    beak.translate(0, head_y - head_radius * 0.15, head_z + head_radius * 0.85 + beak_length * 0.4);
    parts.push(paintFaces(beak, () => look.beak));
  }
  parts.push(...createTail(look, half_length));
  return mergedParts(parts, "bird body");
}

/** The +x wing, hinged at the origin: tapering toward its tip and swept back, the tip darker. */
function createWing(look: IBirdLook, span: number): BufferGeometry {
  const chord: number = look.wing_chord;
  const bat: boolean = look.silhouette === "bat";
  const taper: number = bat ? 0.35 : 0.6;
  const sweep: number = bat ? 0.1 : 0.45;
  const wing = prepared(new BoxGeometry(span, look.body_length * 0.025, chord, 3, 1, 1));
  wing.translate(span / 2, 0, 0);
  const position = wing.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const f: number = Math.max(0, Math.min(1, position.getX(i) / span));
    // The leading edge a little ahead of the shoulder, narrowing and sweeping back outward
    const z: number = position.getZ(i) - chord * 0.2;
    position.setZ(i, z * (1 - taper * f) - sweep * f * chord);
  }
  return paintFaces(wing, (x) => (x / span > 0.62 ? look.wing_tip : look.wing));
}

/** A kind's model, at its real size. */
export function createBirdModel(look: IBirdLook): IBirdModel {
  const [w, h, half_length] = bodyHalfExtents(look);
  const hinge: readonly [number, number, number] = [w * 0.75, h * 0.35, half_length * 0.15];
  const span: number = Math.max(look.wingspan / 2 - hinge[0], look.wing_chord);
  const wing_right = mergedParts([createWing(look, span)], "bird wing");
  return {
    body: createBody(look),
    wing_right,
    wing_left: mirroredX(wing_right),
    hinge,
  };
}

import type { BufferGeometry } from "three";

/**
 * One leg's swing as the skirt sees it: the thigh's rotation about the hip
 * (relative to the torso the skirt hangs from — negative swings forward)
 * and the knee's bend (positive folds the shin back), as the rig's
 * `legLeft` / `lowerLegLeft` groups carry them.
 */
export interface ILegSwing {
  thigh: number;
  knee: number;
}

export interface ISkirtLegPose {
  readonly left: ILegSwing;
  readonly right: ILegSwing;
}

/** How far the skirt may be swung forward (a lap when sitting) and back. */
const MAX_FORWARD_SWING: number = 1.45;
const MAX_BACKWARD_SWING: number = 1.25;

/**
 * What a skirt's cloth needs to follow the legs, per vertex: where it rests,
 * how far below the hip joints it hangs, how fully it is carried by the
 * legs (not at all at the waist, fully once well below the hips), and how
 * it faces — the front is carried by whichever leg is furthest forward,
 * the back by whichever is furthest back, each side by its own leg.
 */
export interface ISkirtSkin {
  readonly rest: Float32Array;
  readonly restNormals: Float32Array;
  readonly depth: Float32Array;
  readonly carried: Float32Array;
  readonly front: Float32Array;
  readonly back: Float32Array;
  readonly side: Float32Array;
  /** How squarely the vertex faces front (+1) or back (−1), 0 at the sides. */
  readonly facing: Float32Array;
  /** 1 for vertices on the left leg's side (−x), 0 on the right's. */
  readonly onLeft: Uint8Array;
}

/**
 * Read the skin off a skirt geometry at rest (heights up from the hip
 * joints, the origin). `carriedFrom` is how far below the hip joints the
 * cloth takes to be carried fully by the legs.
 */
export function createSkirtSkin(geometry: BufferGeometry, carriedFrom: number): ISkirtSkin {
  const rest = Float32Array.from(geometry.getAttribute("position").array);
  const restNormals = Float32Array.from(geometry.getAttribute("normal").array);
  const count: number = rest.length / 3;
  const skin: ISkirtSkin = {
    rest,
    restNormals,
    depth: new Float32Array(count),
    carried: new Float32Array(count),
    front: new Float32Array(count),
    back: new Float32Array(count),
    side: new Float32Array(count),
    facing: new Float32Array(count),
    onLeft: new Uint8Array(count),
  };
  for (let i = 0; i < count; i++) {
    const x: number = rest[i * 3]!;
    const y: number = rest[i * 3 + 1]!;
    const z: number = rest[i * 3 + 2]!;
    const depth: number = Math.max(0, -y);
    const s: number = Math.min(1, depth / Math.max(1e-6, carriedFrom));
    const across: number = Math.hypot(x, z) || 1;
    const cos: number = z / across;
    const sin: number = x / across;
    skin.depth[i] = depth;
    skin.carried[i] = s * s * (3 - 2 * s);
    skin.front[i] = cos > 0 ? cos * cos : 0;
    skin.back[i] = cos < 0 ? cos * cos : 0;
    skin.side[i] = sin * sin;
    skin.facing[i] = cos;
    skin.onLeft[i] = x < 0 ? 1 : 0;
  }
  return skin;
}

/**
 * How much of its own leg's swing a vertex takes: all of it at the side,
 * and all of it where the leg swings *into* the cloth (forward under the
 * front, back under the back); swinging away from it, the leg's pull fades
 * toward the face the cloth hangs on, so a leg striding forward does not
 * drag the back of the skirt forward with it while the other leg kicks the
 * back out (which tore a notch in a long skirt's back at a sprint).
 */
export function ownLegSwing(own: number, facing: number): number {
  const into: boolean = facing >= 0 ? own <= 0 : own >= 0;
  return into ? own : own * (1 - Math.abs(facing));
}

/**
 * The angle from straight down (about the hip, in the leg's swing) of the
 * point `depth` down a leg: the thigh's own angle above the knee, and below
 * it the chord to the point on the bent shin — so a long skirt follows a
 * shin kicked back behind a stride.
 */
export function legChordAngle(leg: ILegSwing, depth: number, thighLength: number): number {
  if (depth <= thighLength) {
    return leg.thigh;
  }
  const shin: number = leg.thigh + leg.knee;
  const below: number = depth - thighLength;
  const y: number = -thighLength * Math.cos(leg.thigh) - below * Math.cos(shin);
  const z: number = -thighLength * Math.sin(leg.thigh) - below * Math.sin(shin);
  return Math.atan2(-z, -y);
}

/**
 * Swing the skirt's cloth with the legs: each vertex rotates about the hip
 * joints' axis by the swing of the legs at its depth — the front by the
 * leg furthest forward, the back by the leg furthest back, the sides by
 * their own legs, blended round the skirt — so a stride stretches it
 * between the legs and a crouch lifts it into a lap instead of the legs
 * poking through (a leg swinging away from the cloth pulls it less: see
 * `ownLegSwing`). Writes the posed positions and normals.
 */
export function poseSkirt(
  skin: ISkirtSkin,
  pose: ISkirtLegPose,
  thighLength: number,
  positions: Float32Array,
  normals: Float32Array,
): void {
  const count: number = skin.depth.length;
  for (let i = 0; i < count; i++) {
    const o: number = i * 3;
    const carried: number = skin.carried[i]!;
    let swing: number = 0;
    if (carried > 0) {
      const depth: number = skin.depth[i]!;
      const left: number = legChordAngle(pose.left, depth, thighLength);
      const right: number = legChordAngle(pose.right, depth, thighLength);
      const forward: number = Math.min(0, left, right);
      const backward: number = Math.max(0, left, right);
      const own: number = ownLegSwing(skin.onLeft[i] === 1 ? left : right, skin.facing[i]!);
      swing =
        carried *
        (skin.front[i]! * forward + skin.back[i]! * backward + skin.side[i]! * own);
      swing = Math.max(-MAX_FORWARD_SWING, Math.min(MAX_BACKWARD_SWING, swing));
    }
    const cos: number = Math.cos(swing);
    const sin: number = Math.sin(swing);
    const y: number = skin.rest[o + 1]!;
    const z: number = skin.rest[o + 2]!;
    positions[o] = skin.rest[o]!;
    positions[o + 1] = y * cos - z * sin;
    positions[o + 2] = y * sin + z * cos;
    const ny: number = skin.restNormals[o + 1]!;
    const nz: number = skin.restNormals[o + 2]!;
    normals[o] = skin.restNormals[o]!;
    normals[o + 1] = ny * cos - nz * sin;
    normals[o + 2] = ny * sin + nz * cos;
  }
}

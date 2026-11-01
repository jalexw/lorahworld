import type { SkirtRipples } from "@/game/equipment/legwear-styles";
import { torsoRingAt, type TorsoRing } from "./torso-profile";

/** Everything a skirt's shape is built from, in rig units (heights up from the hip joints). */
export interface SkirtShapeInput {
  /** The wearer's torso cross sections (`createTorsoRings`), unscaled. */
  readonly rings: readonly TorsoRing[];
  /** How much wider the torso is drawn (`bodyScale`), across and front to back. */
  readonly bodyScale: number;
  /** The waistband: the top of the skirt, tucked under the belt. */
  readonly top: number;
  /** How far below the hip joints the hem falls. */
  readonly hemDepth: number;
  /** How far the skirt widens per unit it falls below the hips. */
  readonly flare: number;
  readonly ripples?: SkirtRipples;
  /** The hip joints' distance from the centre line and the thighs' radius there, which the skirt always clears. */
  readonly hipJointX: number;
  readonly thighRadius: number;
  /**
   * How much further out than a skirt it hangs: a tunic's or robe's hem
   * worn over a skirt hangs just outside it rather than through it.
   */
  readonly outset?: number;
}

/** A skirt's shape: a cross section at every height, and the ripples pressed round it. */
export interface SkirtProfile {
  readonly top: number;
  /** The hem's height (below the hip joints, so negative). */
  readonly hem: number;
  /** The skirt's smooth cross section at `y` (held at the ends beyond them). */
  ringAt(y: number): TorsoRing;
  /** How far the pleats or folds push the surface out (or in) at `angle` round it, at `y`. */
  ripple(angle: number, y: number): number;
}

/** Just outside the shirt's hem and inside the belt, which hides the skirt's top edge. */
export const SKIRT_INFLATE: number = 0.01;
/** How finely the body under the skirt is sampled. */
const SAMPLE_STEP: number = 0.005;
/** How softly the A-line's flare sets in below the hips (rig units). */
const FLARE_EASE: number = 0.08;
/** How far outside the thighs the skirt keeps, as a share of their reach. */
const THIGH_CLEARANCE: number = 1.06;
/**
 * How far above the hip joints the skirt starts easing out to clear the
 * thighs, which it clears fully from the hip joints down (on a slim
 * `bodyScale` the hips are narrower than the thighs).
 */
const THIGH_CLEARANCE_RAMP: number = 0.1;

/** A triangle wave of period 1 in [-1, 1]: sharp creases, for pleats. */
function triangleWave(u: number): number {
  const phase: number = u - Math.floor(u);
  return 1 - 4 * Math.abs(phase - 0.5);
}

/**
 * The skirt hangs from the waistband over the body, never tucking in
 * below its widest point (it falls straight from the hips or the seat,
 * where the trousers would close round the crotch), clears the thighs,
 * and widens below the hips by its `flare` — an A-line that sets in
 * softly rather than with a kink.
 */
export function createSkirtProfile(input: SkirtShapeInput): SkirtProfile {
  const { top, bodyScale } = input;
  const inflate: number = SKIRT_INFLATE + (input.outset ?? 0);
  const hem: number = -Math.max(0, input.hemDepth);
  const count: number = Math.max(2, Math.ceil((top - hem) / SAMPLE_STEP) + 1);
  const step: number = (top - hem) / (count - 1);

  // The widest of the body from the waistband down to each height...
  const halfWidths: number[] = [];
  const fronts: number[] = [];
  const backs: number[] = [];
  let widestY: number = top;
  let halfWidth: number = 0;
  let front: number = 0;
  let back: number = 0;
  for (let i = 0; i < count; i++) {
    const y: number = top - i * step;
    const ring: TorsoRing = torsoRingAt(input.rings, y);
    if (ring.halfWidth * bodyScale > halfWidth) {
      halfWidth = ring.halfWidth * bodyScale;
      widestY = y;
    }
    front = Math.max(front, ring.front * bodyScale);
    back = Math.max(back, ring.back * bodyScale);
    halfWidths.push(halfWidth);
    fronts.push(front);
    backs.push(back);
  }

  // ...flaring out below the widest of the hips, clear of the thighs
  const thighReach: number = (input.hipJointX + input.thighRadius) * THIGH_CLEARANCE;
  const thighDepth: number = input.thighRadius * THIGH_CLEARANCE * 1.15;
  const centerZ: number = torsoRingAt(input.rings, widestY).z * bodyScale;
  const samples: TorsoRing[] = halfWidths.map((width: number, i: number): TorsoRing => {
    const y: number = top - i * step;
    const drop: number = Math.max(0, widestY - y);
    const flare: number = (input.flare * drop * drop) / (drop + FLARE_EASE);
    const clear: number = Math.max(0, Math.min(1, (THIGH_CLEARANCE_RAMP - y) / THIGH_CLEARANCE_RAMP));
    return {
      y,
      halfWidth: Math.max(width, thighReach * clear) + inflate + flare,
      front: Math.max(fronts[i]!, thighDepth * clear) + inflate + flare,
      back: Math.max(backs[i]!, thighDepth * clear) + inflate + flare,
      z: y >= widestY ? torsoRingAt(input.rings, y).z * bodyScale : centerZ,
    };
  });

  const ripples: SkirtRipples | undefined = input.ripples;
  return {
    top,
    hem,
    ringAt(y: number): TorsoRing {
      const at: number = Math.max(0, Math.min(count - 1, (top - y) / step));
      const i: number = Math.min(count - 2, Math.floor(at));
      const t: number = at - i;
      const a: TorsoRing = samples[i]!;
      const b: TorsoRing = samples[i + 1]!;
      const mix = (from: number, to: number): number => from + (to - from) * t;
      return {
        y,
        halfWidth: mix(a.halfWidth, b.halfWidth),
        front: mix(a.front, b.front),
        back: mix(a.back, b.back),
        z: mix(a.z, b.z),
      };
    },
    ripple(angle: number, y: number): number {
      if (!ripples || ripples.count <= 0 || top <= hem) {
        return 0;
      }
      const progress: number = Math.max(0, Math.min(1, (top - y) / (top - hem)));
      const turns: number = (angle / (Math.PI * 2)) * ripples.count;
      const wave: number =
        ripples.shape === "pleats" ? triangleWave(turns) : Math.sin(turns * Math.PI * 2);
      return ripples.depth * wave * Math.pow(progress, 1.3);
    },
  };
}

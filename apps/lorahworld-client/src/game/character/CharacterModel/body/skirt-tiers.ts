import type { SkirtStyle } from "@/game/equipment/legwear-styles";
import type { TorsoRing } from "./torso-profile";
import type { SkirtProfile } from "./skirt-profile";

/** How far each tier's top tucks inside the tier above it, beyond that tier's ripples. */
const TIER_TUCK: number = 0.004;
/** How far a tier hangs on past the top of the next one, as a share of its height. */
const TIER_OVERLAP: number = 0.35;

/** A skirt as the shells it is sewn from, and how far out of its profile they reach. */
export interface ISkirtTiers {
  /** One profile per shell, top first: the whole skirt, or each of its tiers. */
  readonly tiers: readonly SkirtProfile[];
  /** How far the outermost cloth reaches outside the skirt's profile at `y` (its ripples, its tiers' flounce). */
  reach(y: number): number;
}

/** A triangle wave of period 1 in [-1, 1]: sharp creases, for pleats. */
function triangleWave(u: number): number {
  const phase: number = u - Math.floor(u);
  return 1 - 4 * Math.abs(phase - 0.5);
}

/**
 * Cut a skirt into its tiers: each hangs from a seam a share of the way
 * down, widening by the tiers' `ruffle` on top of the skirt's own A-line so
 * it stands out over the top of the next, which starts tucked just inside
 * it — a frill at every seam. The style's ripples are pressed round each
 * tier, deepening to its own hem. A skirt without tiers is the one shell.
 */
export function createSkirtTiers(profile: SkirtProfile, style: SkirtStyle): ISkirtTiers {
  const ripples = style.ripples;
  const depth: number = ripples?.depth ?? 0;
  const tiers = style.tiers;
  if (!tiers || tiers.count <= 1) {
    const length: number = Math.max(1e-6, profile.top - profile.hem);
    return {
      tiers: [profile],
      reach: (y: number): number => depth * Math.pow(Math.max(0, Math.min(1, (profile.top - y) / length)), 1.3),
    };
  }

  const count: number = Math.round(tiers.count);
  const height: number = (profile.top - profile.hem) / count;
  const tuck: number = depth + TIER_TUCK;
  const step: number = tiers.ruffle * height - tuck;
  const tierTop = (k: number): number => profile.top - k * height;
  const tierHem = (k: number): number =>
    k === count - 1 ? profile.hem : tierTop(k + 1) - height * TIER_OVERLAP;
  const flounce = (k: number, y: number): number =>
    Math.max(0, k * step) + tiers.ruffle * Math.max(0, tierTop(k) - y);
  const wave = (angle: number): number => {
    if (!ripples || ripples.count <= 0) {
      return 0;
    }
    const turns: number = (angle / (Math.PI * 2)) * ripples.count;
    return ripples.shape === "pleats" ? triangleWave(turns) : Math.sin(turns * Math.PI * 2);
  };

  const shells: SkirtProfile[] = [];
  for (let k = 0; k < count; k++) {
    const top: number = tierTop(k);
    const hem: number = tierHem(k);
    shells.push({
      top,
      hem,
      ringAt: (y: number): TorsoRing => profile.ringAt(y),
      ripple: (angle: number, y: number): number => {
        const progress: number = Math.max(0, Math.min(1, (top - y) / (top - hem)));
        return flounce(k, y) + depth * wave(angle) * Math.pow(progress, 1.3);
      },
    });
  }
  return {
    tiers: shells,
    reach: (y: number): number => {
      let reach: number = 0;
      for (let k = 0; k < count; k++) {
        if (y <= tierTop(k) && y >= tierHem(k)) {
          const progress: number = (tierTop(k) - y) / (tierTop(k) - tierHem(k));
          reach = Math.max(reach, flounce(k, y) + depth * Math.pow(progress, 1.3));
        }
      }
      return reach;
    },
  };
}

/**
 * A profile that hangs over another skirt: at every height its own shape
 * or the shape under it pushed out by `clearance(y)` beyond that skirt's
 * outermost cloth, whichever is wider — a dress over a tutu stands out over
 * it like a petticoat instead of the tulle poking through.
 */
export function coverSkirtProfile(
  own: SkirtProfile,
  under: SkirtProfile,
  clearance: (y: number) => number,
): SkirtProfile {
  return {
    top: own.top,
    hem: own.hem,
    ripple: own.ripple,
    ringAt(y: number): TorsoRing {
      const mine: TorsoRing = own.ringAt(y);
      if (y < under.hem) {
        return mine;
      }
      const theirs: TorsoRing = under.ringAt(y);
      const out: number = clearance(y);
      return {
        y,
        halfWidth: Math.max(mine.halfWidth, theirs.halfWidth + out),
        front: Math.max(mine.front, theirs.front + out),
        back: Math.max(mine.back, theirs.back + out),
        z: mine.z,
      };
    },
  };
}

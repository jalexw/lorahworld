// character-metrics.ts
//
// Every measurement the game takes off a character's body, derived from the
// rig the appearance is drawn on (its rig style, its body type) and scaled
// by the appearance's height — never a hand-typed constant. The client
// renders the rig uniformly scaled by the height, so a measurement here is
// a rest-pose landmark of `createPlayerModelShape` times that scale, and the
// server simulation and the client rendering agree on where a character's
// chest, eyes and head are by construction. Retune the rig and everything
// follows.

import { getCharacterHeightScale } from "./character-height";
import {
  createPlayerModelShape,
  type TRigShapedAppearance,
} from "./create-player-model-shape";
import { getCrouchEyeDrop, getCrouchHeadTopDrop } from "./crouch-pose";
import type { IPlayerModelShape } from "./IPlayerModelShape";
import {
  PLAYER_COLLISION_RADIUS,
  type IPlayerCollisionBody,
} from "@/physics/collision/PlayerCollisionBody";

/**
 * The slice of an appearance the body measurements depend on. Callers can
 * hand in a full appearance, a partial one, or nothing at all (an appearance
 * the server never received resolves to the default rig at height 1).
 */
export type TMeasuredAppearance =
  | {
      height?: number | undefined;
      rigStyle?: string | undefined;
      bodyType?: string | undefined;
    }
  | null
  | undefined;

/** A rest-pose landmark height (rig units) scaled to the appearance's height. */
function scaledHeight(
  appearance: TMeasuredAppearance,
  landmark: (shape: IPlayerModelShape) => number,
): number {
  return (
    landmark(createPlayerModelShape(appearance as TRigShapedAppearance)) *
    getCharacterHeightScale(appearance)
  );
}

/** Height above this caster's feet that their spells are launched from: the chest. */
export function getSpellCastHeight(appearance: TMeasuredAppearance): number {
  return scaledHeight(appearance, (shape) => shape.chest.y);
}

/**
 * Height above this character's feet of their eyes: the first-person camera
 * sits here.
 */
export function getCharacterEyeHeight(appearance: TMeasuredAppearance): number {
  return scaledHeight(appearance, (shape) => shape.eyes.y);
}

/** How far the first-person camera sinks while this character crouches. */
export function getCharacterCrouchEyeDrop(
  appearance: TMeasuredAppearance,
): number {
  return scaledHeight(appearance, getCrouchEyeDrop);
}

/**
 * The top of this character's head (the rest pose's rig, before hair), i.e.
 * how tall they stand.
 */
export function getCharacterStandingHeight(
  appearance: TMeasuredAppearance,
): number {
  return scaledHeight(appearance, (shape) => shape.top.y);
}

/**
 * Vertical extent of the body from the feet to the neck, which the portal
 * contact samples walk up. (Block placement keeps out of the whole
 * collision body instead, see `getPlayerCollisionBody`.)
 */
export function getPlayerBodyHeight(appearance: TMeasuredAppearance): number {
  return scaledHeight(appearance, (shape) => shape.torsoTop.y);
}

/**
 * The combat hitbox is a sphere spanning the body from the ankles to the
 * neck: centred halfway between them, with that half-span as its radius. It
 * scales with the whole body, so a taller character is a proportionally
 * bigger target and a shorter one a smaller target.
 */
export function getPlayerHitboxCenterHeight(
  appearance: TMeasuredAppearance,
): number {
  return scaledHeight(
    appearance,
    (shape) => (shape.ankleLeft.y + shape.torsoTop.y) / 2,
  );
}

export function getPlayerHitboxRadius(appearance: TMeasuredAppearance): number {
  return scaledHeight(
    appearance,
    (shape) => (shape.torsoTop.y - shape.ankleLeft.y) / 2,
  );
}

/** Height above the feet a thrown item leaves the body from: the middle of the torso. */
export function getThrownItemReleaseHeight(
  appearance: TMeasuredAppearance,
): number {
  return scaledHeight(appearance, (shape) => shape.torsoCenter.y);
}

/** Height above the feet a killed player's stacks pop out of the body from: the hips. */
export function getDeathDropReleaseHeight(
  appearance: TMeasuredAppearance,
): number {
  return scaledHeight(appearance, (shape) => shape.torsoBottom.y);
}

/**
 * How tall this character is while crouching: the standing height less
 * what the crouch pose takes off the top of the head.
 */
export function getCharacterCrouchingHeight(
  appearance: TMeasuredAppearance,
): number {
  return scaledHeight(
    appearance,
    (shape) => shape.top.y - getCrouchHeadTopDrop(shape),
  );
}

/**
 * The box this character collides with the world as (see
 * `PlayerCollisionBody.ts`): as tall as they stand — or as they crouch —
 * with the footprint every character shares so that a one-block hallway
 * fits them all.
 */
export function getPlayerCollisionBody(
  appearance: TMeasuredAppearance,
): IPlayerCollisionBody {
  return {
    radius: PLAYER_COLLISION_RADIUS,
    height: getCharacterStandingHeight(appearance),
    crouch_height: getCharacterCrouchingHeight(appearance),
  };
}

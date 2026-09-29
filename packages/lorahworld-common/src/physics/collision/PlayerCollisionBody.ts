// PlayerCollisionBody.ts
//
// The shape a player collides with the world as: an upright box standing
// on the player's position (their feet), `radius` out from it on both
// horizontal axes and `height` tall — `crouch_height` while crouching.
// Axis-aligned like the block lattice, so a player pressed against a wall
// rests flush on its face, the same distance away whichever way they are
// facing.
//
// The heights are the character's own (see `getPlayerCollisionBody` in
// `@/player/character-metrics`): a taller character needs a taller tunnel.
// The radius is the same for everyone — see PLAYER_COLLISION_RADIUS.

/**
 * Half the width of every player's collision footprint. The rigs are
 * broader than a block (the classic torso is about a block across and its
 * head wider still), so no radius keeps every limb out of every wall; this
 * one keeps the torso's core out of walls and the first-person camera well
 * clear of them, while a one-block-wide hallway still fits every character
 * with a tenth of a block to spare on each side (Minecraft's player, a 0.6
 * block wide box, brushes walls with its arms the same way).
 */
export const PLAYER_COLLISION_RADIUS = 0.4 as const satisfies number;

/** A box standing on a body's position: what the collision queries take. */
export interface ICollisionBox {
  /** Half the width of the box's square footprint on the ground plane. */
  readonly radius: number;
  /** From the feet to the top of the head. */
  readonly height: number;
}

export interface IPlayerCollisionBody extends ICollisionBox {
  /** From the feet to the top of the head while crouching. */
  readonly crouch_height: number;
}

/** The box a player's body is right now: standing, or crouched. */
export function playerCollisionBox(
  body: IPlayerCollisionBody,
  crouching: boolean,
): ICollisionBox {
  return crouching
    ? { radius: body.radius, height: body.crouch_height }
    : body;
}

function isPositiveFinite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/**
 * A usable body: any non-finite or non-positive dimension falls back to the
 * given default rather than poisoning the simulation, and a crouch never
 * stands taller than the body does.
 */
export function sanitizePlayerCollisionBody(
  body: Partial<IPlayerCollisionBody> | null | undefined,
  fallback: IPlayerCollisionBody,
): IPlayerCollisionBody {
  const radius = body?.radius;
  const height = body?.height;
  const crouch_height = body?.crouch_height;
  if (
    isPositiveFinite(radius) &&
    isPositiveFinite(height) &&
    isPositiveFinite(crouch_height) &&
    crouch_height <= height
  ) {
    return body as IPlayerCollisionBody;
  }
  const sane_height: number = isPositiveFinite(height)
    ? height
    : fallback.height;
  return {
    radius: isPositiveFinite(radius) ? radius : fallback.radius,
    height: sane_height,
    crouch_height: Math.min(
      sane_height,
      isPositiveFinite(crouch_height) ? crouch_height : fallback.crouch_height,
    ),
  };
}

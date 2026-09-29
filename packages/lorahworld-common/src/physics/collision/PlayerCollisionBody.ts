// PlayerCollisionBody.ts
//
// The shape a player collides with the world as: an upright box standing
// on the player's position (their feet), `radius` out from it on both
// horizontal axes and `height` tall. Axis-aligned like the block lattice, so
// a player pressed against a wall rests flush on its face, the same distance
// away whichever way they are facing.
//
// The height is the character's own (see `getPlayerCollisionBody` in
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

export interface IPlayerCollisionBody {
  /** Half the width of the body's square footprint on the ground plane. */
  readonly radius: number;
  /** From the feet to the top of the head. */
  readonly height: number;
}

function isPositiveFinite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/**
 * A usable body: any non-finite or non-positive dimension falls back to the
 * given default rather than poisoning the simulation.
 */
export function sanitizePlayerCollisionBody(
  body: Partial<IPlayerCollisionBody> | null | undefined,
  fallback: IPlayerCollisionBody,
): IPlayerCollisionBody {
  const radius = body?.radius;
  const height = body?.height;
  if (isPositiveFinite(radius) && isPositiveFinite(height)) {
    return body as IPlayerCollisionBody;
  }
  return {
    radius: isPositiveFinite(radius) ? radius : fallback.radius,
    height: isPositiveFinite(height) ? height : fallback.height,
  };
}

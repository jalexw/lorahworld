import type { ILorahworldServerGameState } from "../game-state-schema";
import { SPELL_CAST_FORWARD_OFFSET } from "@/Combat/combat-constants";
import { getSpellCastHeight } from "@/Combat/character-metrics";

/**
 * Where a player's projectile — a spell's orb, an arrow — leaves their
 * body: at their chest (the cast height their rig and height give them,
 * which is also where the third-person aim ray starts) and a little way
 * out along the aim `direction`, so it does not collide with them at once.
 * Null for a player with no position.
 */
export function getPlayerProjectileOrigin(
  state: ILorahworldServerGameState,
  uid: string,
  direction: readonly [number, number, number],
): [number, number, number] | null {
  const movementData = state.player_positions[uid];
  if (!movementData) {
    return null;
  }
  const castHeight: number = getSpellCastHeight(state.player_appearances[uid]);
  return [
    movementData.position[0] + direction[0] * SPELL_CAST_FORWARD_OFFSET,
    movementData.position[1] + castHeight + direction[1] * SPELL_CAST_FORWARD_OFFSET,
    movementData.position[2] + direction[2] * SPELL_CAST_FORWARD_OFFSET,
  ];
}

/** An aim pitch from the wire, finite and within straight up / down. */
export function clampAimPitch(pitch: number): number {
  return Math.max(
    -Math.PI / 2,
    Math.min(Math.PI / 2, Number.isFinite(pitch) ? pitch : 0),
  );
}

/** An aim yaw from the wire, finite. */
export function sanitizeAimYaw(yaw: number): number {
  return Number.isFinite(yaw) ? yaw : 0;
}

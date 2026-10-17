import {
  MOB_SPAWN_MAX_RADIUS,
  MOB_SPAWN_MIN_RADIUS,
  MOB_SPAWN_PLACEMENT_ATTEMPTS,
} from "@/Combat/combat-constants";
import type { ILorahworldServerGameState } from "../game-state-schema";

/** Random source in [0, 1); injectable so tests can pin the placement. */
export type TSpawnRoll = () => number;

/**
 * Whether a spot is at least `MOB_SPAWN_MIN_RADIUS` (horizontally) from
 * every one of the given players — a mob spawned in the ring around one
 * player must not land on top of another.
 */
export function isClearOfPlayers(
  state: ILorahworldServerGameState,
  players: readonly string[],
  x: number,
  z: number,
): boolean {
  for (const uid of players) {
    const position = state.player_positions[uid]?.position;
    if (
      position &&
      Math.hypot(position[0] - x, position[2] - z) < MOB_SPAWN_MIN_RADIUS
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Find where a mob spawns: a spot in the ring between `MOB_SPAWN_MIN_RADIUS`
 * and `MOB_SPAWN_MAX_RADIUS` around a random living player (near enough to
 * find them, far enough not to appear on top of them), and no nearer than
 * the inner radius to any other living player either, nor anywhere
 * `isSpotAllowed` refuses (open water). Tries up to
 * `MOB_SPAWN_PLACEMENT_ATTEMPTS` spots, each around a freshly picked
 * player; null when none of them is clear (a crowd standing in a circle
 * leaves nowhere to spawn this time).
 */
export function findMobSpawnSpot(
  state: ILorahworldServerGameState,
  livingPlayers: readonly string[],
  roll: TSpawnRoll = Math.random,
  isSpotAllowed: (x: number, z: number) => boolean = () => true,
): { x: number; z: number } | null {
  if (livingPlayers.length === 0) {
    return null;
  }
  for (let attempt = 0; attempt < MOB_SPAWN_PLACEMENT_ATTEMPTS; attempt++) {
    const anchorUid: string | undefined =
      livingPlayers[Math.floor(roll() * livingPlayers.length)];
    const anchor = anchorUid ? state.player_positions[anchorUid] : undefined;
    if (!anchor) {
      continue;
    }
    const angle: number = roll() * Math.PI * 2;
    const radius: number =
      MOB_SPAWN_MIN_RADIUS + roll() * (MOB_SPAWN_MAX_RADIUS - MOB_SPAWN_MIN_RADIUS);
    const x: number = anchor.position[0] + Math.sin(angle) * radius;
    const z: number = anchor.position[2] + Math.cos(angle) * radius;
    if (isClearOfPlayers(state, livingPlayers, x, z) && isSpotAllowed(x, z)) {
      return { x, z };
    }
  }
  return null;
}

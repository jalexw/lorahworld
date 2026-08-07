// Placement policy for character models: decides when a model should be
// snapped directly onto its target position instead of smoothly lerping
// toward it.

/**
 * Corrections larger than this are treated as teleports (respawns, world
 * changes, server-side repositioning) and snap instead of gliding the
 * character across the map.
 */
export const TELEPORT_SNAP_DISTANCE_METERS = 8;

export function shouldSnapCharacterToTarget(
  alreadyPlaced: boolean,
  current: readonly [number, number, number],
  target: readonly [number, number, number],
): boolean {
  if (!alreadyPlaced) {
    // The model just mounted at the group default origin — it has never been
    // placed at an authoritative position, so any lerp would visibly glide
    // the character in from (0, 0, 0). Place it exactly on target instead.
    return true;
  }
  const dx = target[0] - current[0];
  const dy = target[1] - current[1];
  const dz = target[2] - current[2];
  return (
    dx * dx + dy * dy + dz * dz >
    TELEPORT_SNAP_DISTANCE_METERS * TELEPORT_SNAP_DISTANCE_METERS
  );
}

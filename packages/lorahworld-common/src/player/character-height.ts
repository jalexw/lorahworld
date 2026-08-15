/**
 * Bounds of the appearance's `height` option — a multiplier applied uniformly
 * to the whole character model (1 is the classic rig). The appearance schema
 * and the character editor's slider both read these bounds, so widening the
 * range changes what players can save and what the editor offers at once.
 */
export const CHARACTER_HEIGHT_SCALE = {
  min: 0.8,
  max: 1.2,
  default: 1,
} as const;

/**
 * The height scale a character stands at, resolved from their appearance.
 *
 * Every height-derived measurement — where a spell leaves the caster, the
 * first-person eye level, the combat hitbox, the overhead health bar — is a
 * base measurement of the classic rig times this scale, so the server
 * simulation and the client rendering agree on how tall a character is by
 * construction. Missing or out-of-bounds values resolve to the clamped
 * default, so appearances saved before the option existed keep their size.
 */
export function getCharacterHeightScale(
  appearance?: { height?: number | undefined } | null,
): number {
  const height: number | undefined = appearance?.height;
  if (typeof height !== "number" || !Number.isFinite(height)) {
    return CHARACTER_HEIGHT_SCALE.default;
  }
  return Math.min(
    CHARACTER_HEIGHT_SCALE.max,
    Math.max(CHARACTER_HEIGHT_SCALE.min, height),
  );
}

export default getCharacterHeightScale;

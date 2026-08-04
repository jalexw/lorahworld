import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

/**
 * A stable string identifying an appearance, used to cache rendered headshots.
 *
 * Appearances reach us from several places (the socket, the editor store,
 * localStorage) with no guaranteed key order, so keys are sorted rather than
 * serialized as-is: two equal appearances must produce one cache entry.
 * Fields set to `undefined` are dropped, so they match an appearance that
 * simply omits them.
 */
export function characterAppearanceCacheKey(
  appearance: PlayerAppearanceDefinition,
): string {
  const entries = Object.entries(appearance)
    .filter(([, value]: [string, unknown]): boolean => value !== undefined)
    .sort(([a]: [string, unknown], [b]: [string, unknown]): number =>
      a < b ? -1 : a > b ? 1 : 0,
    );

  return JSON.stringify(entries);
}

export default characterAppearanceCacheKey;

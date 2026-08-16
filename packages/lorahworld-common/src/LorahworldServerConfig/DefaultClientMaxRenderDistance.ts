/**
 * Default for the server's `client_max_render_distance`: the farthest chunk
 * distance (Chebyshev, in chunks) from a player the server will answer
 * `queryTerrain` requests for — and therefore the upper bound of the
 * client's render distance setting. Admins are exempt from the cap.
 *
 * Kept under 15 so a full render-distance square stays within the game
 * loop's per-query chunk cap ((2*15+1)^2 = 961 <= 1024).
 */
export const DefaultClientMaxRenderDistance = 12 as const satisfies number;
export default DefaultClientMaxRenderDistance;

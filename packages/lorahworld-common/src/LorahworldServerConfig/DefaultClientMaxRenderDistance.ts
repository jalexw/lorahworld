/**
 * Default for the server's `client_max_render_distance`: the farthest chunk
 * distance (Chebyshev, in chunks) from a player the server will answer
 * `queryTerrain` requests for — and therefore the upper bound of the
 * client's render distance setting. Admins are exempt from the cap.
 *
 * Kept at 15 or less so a full render-distance square stays within the
 * game loop's per-query chunk cap ((2*14+1)^2 = 841 <= 1024; 15 would be
 * 961).
 */
export const DefaultClientMaxRenderDistance = 14 as const satisfies number;
export default DefaultClientMaxRenderDistance;

/**
 * Default for the server's `client_max_render_distance`: the farthest chunk
 * distance (Chebyshev, in chunks) from a player the server will answer
 * `queryTerrain` requests for — and therefore the upper bound of the
 * client's render distance setting. Admins are exempt from the cap.
 *
 * The server answers queries a budget's worth of chunks per tick, so a
 * larger cap no longer lengthens ticks; what it costs is chunks generated
 * (and kept) around every player, payload bytes, and the client's draw
 * calls and memory for a bigger square.
 */
export const DefaultClientMaxRenderDistance = 14 as const satisfies number;
export default DefaultClientMaxRenderDistance;

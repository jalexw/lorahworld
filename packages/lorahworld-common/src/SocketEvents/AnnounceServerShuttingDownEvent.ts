import type { z as zod } from "zod";

/**
 * The server is shutting down (a restart, a deploy): sent to every
 * connected socket, lobby included, before its worlds stop and save the
 * players in them. The server disconnects the sockets once that is done
 * (Socket.IO's "io server disconnect"), so a client that heard this and is
 * then disconnected knows its player's progress was saved. Clients replace
 * whatever is on screen with the server shutdown screen and wait for the
 * server to come back.
 */
export function createAnnounceServerShuttingDownEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("serverShuttingDown"),
      server_timestamp: z.number().nonnegative(),
    })
    .strict();
}

export type AnnounceServerShuttingDownEvent = zod.infer<
  ReturnType<typeof createAnnounceServerShuttingDownEventSchema>
>;

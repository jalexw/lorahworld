// resolve-world-id.ts
//
// Decides which world a connecting socket belongs to. The unmodified client
// never specifies a world, so it falls back to the configured default world.
// As a zero-client-change hook for hosting multiple worlds, an optional
// `world_id` in the Socket.IO handshake query is honored when present and
// valid; this lets the multi-world infrastructure be exercised without
// touching the client or the shared JoinGameRequest schema.

import { MAX_WORLD_ID_LENGTH } from "@lorahworld/common/WorldDefinition";
import type { ILogger } from "@lorahworld/common/ILogger";

export function resolveWorldId(
  rawWorldId: unknown,
  defaultWorldId: string,
  logger?: ILogger,
): string {
  if (typeof rawWorldId !== "string") {
    return defaultWorldId;
  }
  const candidate: string = rawWorldId.trim();
  if (candidate.length === 0) {
    return defaultWorldId;
  }
  if (candidate.length > MAX_WORLD_ID_LENGTH) {
    logger?.warn(
      `Ignoring requested world id of length ${candidate.length} (max ${MAX_WORLD_ID_LENGTH}); using default world '${defaultWorldId}'.`,
    );
    return defaultWorldId;
  }
  return candidate;
}

export default resolveWorldId;

// socket-heartbeat-config.ts
//
// How long a game socket may leave the server's heartbeat unanswered
// before it is dropped (`SOCKET_PING_TIMEOUT_MS`). Socket.IO pings every
// 25 seconds and by default drops a socket that has not answered within
// 20 — a disconnect the server handles like a playerLeave, so whatever the
// socket had in a world is gone. A page whose main thread is held up that
// long is dropped: the PR screenshot bot's software-rendered pages are, on
// the GPU-less runner, so its workflow raises this. The client reads the
// value from the handshake and waits as long for the pings.

/** Socket.IO's own default. */
export const DEFAULT_SOCKET_PING_TIMEOUT_MS = 20_000 as const satisfies number;
const MIN_SOCKET_PING_TIMEOUT_MS = 1_000 as const satisfies number;
const MAX_SOCKET_PING_TIMEOUT_MS = 600_000 as const satisfies number;

/** Pure: the heartbeat timeout set in the environment, or the default when unset. */
export function parseSocketPingTimeoutMs(raw: string | undefined): number {
  const value: string | undefined = raw?.trim();
  if (!value) {
    return DEFAULT_SOCKET_PING_TIMEOUT_MS;
  }
  const parsed: number = Number(value);
  if (
    !Number.isInteger(parsed) ||
    parsed < MIN_SOCKET_PING_TIMEOUT_MS ||
    parsed > MAX_SOCKET_PING_TIMEOUT_MS
  ) {
    throw new TypeError(
      `Environment variable 'SOCKET_PING_TIMEOUT_MS' must be a whole number of milliseconds between ${MIN_SOCKET_PING_TIMEOUT_MS} and ${MAX_SOCKET_PING_TIMEOUT_MS}!`,
    );
  }
  return parsed;
}

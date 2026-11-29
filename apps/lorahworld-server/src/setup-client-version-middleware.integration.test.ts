// End-to-end coverage for the client version gate: a real Socket.IO server
// on an ephemeral port, spoken to over engine.io long-polling (the same
// handshake path a browser takes), to check what a refused client actually
// receives — the message *and* the refusal in the CONNECT_ERROR's data.
//
//   "40" + json  → CONNECT to "/" carrying the handshake auth payload
//   "40" + json  → server CONNECT ack when the socket is allowed
//   "44" + json  → server CONNECT_ERROR (`{"message", "data"}`) when refused

import { describe, expect, test } from "bun:test";
import { Server as SocketIOServer } from "socket.io";
import { CLIENT_VERSION_REFUSED } from "@lorahworld/common/ClientVersion";
import setupClientVersionMiddleware from "./setup-client-version-middleware";
import setupGameServerPasswordMiddleware from "./setup-game-server-password-middleware";
import type LorahworldServer from "@/lorahworld-server";

interface HandshakeResult {
  connected: boolean;
  error: { message: string; data?: unknown } | null;
  /** Whether the password gate behind the version gate ever ran. */
  passwordGateRan: boolean;
}

async function attemptHandshake(opts: {
  accepted_client_versions: string | null;
  auth: Record<string, unknown>;
}): Promise<HandshakeResult> {
  const io = new SocketIOServer();
  const server = io as unknown as LorahworldServer;
  let passwordGateRan = false;

  setupClientVersionMiddleware({ server, accepted_client_versions: opts.accepted_client_versions });
  // The order main.ts registers them in: the version gate, then the password
  io.use((_socket, next) => {
    passwordGateRan = true;
    next();
  });
  setupGameServerPasswordMiddleware({ server, game_server_password: null });

  io.listen(0);
  const port: number = (io as unknown as { httpServer: { address(): { port: number } } })
    .httpServer.address().port;
  const endpoint = `http://127.0.0.1:${port}/socket.io/?EIO=4&transport=polling`;

  try {
    const openBody: string = await (await fetch(endpoint)).text();
    const sid: string = (JSON.parse(openBody.slice(1)) as { sid: string }).sid;
    await fetch(`${endpoint}&sid=${sid}`, {
      method: "POST",
      body: `40${JSON.stringify(opts.auth)}`,
    });
    const verdict: string = await (await fetch(`${endpoint}&sid=${sid}`)).text();
    if (verdict.startsWith("44")) {
      return {
        connected: false,
        error: JSON.parse(verdict.slice(2)) as { message: string; data?: unknown },
        passwordGateRan,
      };
    }
    if (verdict.startsWith("40")) {
      await fetch(`${endpoint}&sid=${sid}`, { method: "POST", body: "1" });
      return { connected: true, error: null, passwordGateRan };
    }
    throw new Error(`Unexpected handshake reply from server: '${verdict}'`);
  } finally {
    io.close();
  }
}

describe("client version gate (end to end)", () => {
  test("a refused client receives the message and the refusal, before any other gate", async () => {
    const result = await attemptHandshake({
      accepted_client_versions: ">=0.0.39",
      auth: { token: "a.b.c", client_version: "0.0.38" },
    });
    expect(result.connected).toBe(false);
    expect(result.error?.message).toContain("only accepts versions >=0.0.39");
    expect(result.error?.data).toEqual({
      code: CLIENT_VERSION_REFUSED,
      client_version: "0.0.38",
      accepted_client_versions: ">=0.0.39",
    });
    expect(result.passwordGateRan).toBe(false);
  });

  test("a client from before the version was sent is refused once a range is set", async () => {
    const result = await attemptHandshake({
      accepted_client_versions: ">=0.0.39",
      auth: { token: "a.b.c" },
    });
    expect(result.connected).toBe(false);
    expect(result.error?.message).toContain("too old to say its version");
  });

  test("an accepted client goes on to the next gate", async () => {
    const result = await attemptHandshake({
      accepted_client_versions: ">=0.0.39",
      auth: { token: "a.b.c", client_version: "0.0.39" },
    });
    expect(result.connected).toBe(true);
    expect(result.passwordGateRan).toBe(true);
  });

  test("with no range set, a client with no version connects", async () => {
    const result = await attemptHandshake({
      accepted_client_versions: null,
      auth: { token: "a.b.c" },
    });
    expect(result.connected).toBe(true);
  });
});

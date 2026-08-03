// End-to-end coverage for the game server password gate: a real Socket.IO
// server is booted on an ephemeral port and connected to over the engine.io
// long-polling protocol (no socket.io-client dependency needed), so the test
// exercises the same handshake path a browser takes.
//
// Namespace-level packets used below:
//   "40" + json  → CONNECT to "/" carrying the handshake auth payload
//   "40" + json  → server CONNECT ack (`{"sid":...}`) when the socket is allowed
//   "44" + json  → server CONNECT_ERROR (`{"message":...}`) when middleware refused

import { describe, expect, test } from "bun:test";
import { Server as SocketIOServer } from "socket.io";
import setupGameServerPasswordMiddleware, {
  GAME_SERVER_PASSWORD_HEADER,
} from "./setup-game-server-password-middleware";
import type { LorahworldServer } from "@/lorahworld-server";

const PASSWORD = "correct-horse-battery-staple" as const;
const UID = "22222222-2222-2222-2222-222222222222" as const;

interface HandshakeResult {
  /** True when the server accepted the socket into the namespace. */
  connected: boolean;
  /** Error message from a CONNECT_ERROR packet, when refused. */
  error: string | null;
  /** Whether the (stubbed) auth middleware behind the gate ever ran. */
  authMiddlewareRan: boolean;
}

/**
 * Boot a Socket.IO server with the password gate followed by a stub auth
 * middleware, attempt one handshake against it, and tear everything down.
 */
async function attemptHandshake(opts: {
  game_server_password: string | null;
  auth?: Record<string, unknown>;
  headers?: Record<string, string>;
}): Promise<HandshakeResult> {
  const io = new SocketIOServer();
  let authMiddlewareRan = false;

  setupGameServerPasswordMiddleware({
    server: io as unknown as LorahworldServer,
    game_server_password: opts.game_server_password,
  });

  // Stands in for setup-auth-middleware: it must never see a socket that
  // failed the password gate.
  io.use((socket, next) => {
    authMiddlewareRan = true;
    socket.data.uid = UID;
    next();
  });

  io.listen(0);
  const httpServer = (
    io as unknown as { httpServer: { address(): { port: number } } }
  ).httpServer;
  const port: number = httpServer.address().port;
  const endpoint = `http://127.0.0.1:${port}/socket.io/?EIO=4&transport=polling`;

  try {
    // 1. Open the transport; the reply is an engine.io OPEN packet ("0" + json).
    const open = await fetch(endpoint, { headers: opts.headers });
    const openBody: string = await open.text();
    expect(openBody.startsWith("0")).toBe(true);
    const sid: string = (JSON.parse(openBody.slice(1)) as { sid: string }).sid;

    // 2. Ask to join the "/" namespace, carrying the handshake auth payload.
    await fetch(`${endpoint}&sid=${sid}`, {
      method: "POST",
      body: `40${JSON.stringify(opts.auth ?? {})}`,
    });

    // 3. Poll for the server's verdict.
    const poll = await fetch(`${endpoint}&sid=${sid}`);
    const verdict: string = await poll.text();

    if (verdict.startsWith("44")) {
      const { message } = JSON.parse(verdict.slice(2)) as { message: string };
      return { connected: false, error: message, authMiddlewareRan };
    }
    if (verdict.startsWith("40")) {
      // Close the transport so the server has nothing left to wait on.
      await fetch(`${endpoint}&sid=${sid}`, { method: "POST", body: "1" });
      return { connected: true, error: null, authMiddlewareRan };
    }
    throw new Error(`Unexpected handshake reply from server: '${verdict}'`);
  } finally {
    io.close();
  }
}

describe("game server password gate (end to end)", () => {
  test("rejects a connection that supplies no password", async () => {
    const result = await attemptHandshake({
      game_server_password: PASSWORD,
      auth: { uid: UID },
    });
    expect(result.connected).toBe(false);
    expect(result.error).toMatch(/password required/);
    expect(result.authMiddlewareRan).toBe(false);
  });

  test("rejects a connection that supplies the wrong password", async () => {
    const result = await attemptHandshake({
      game_server_password: PASSWORD,
      auth: { uid: UID, password: "hunter2" },
    });
    expect(result.connected).toBe(false);
    expect(result.error).toMatch(/incorrect game server password/);
    expect(result.authMiddlewareRan).toBe(false);
  });

  test("rejects a connection that supplies a near-miss password", async () => {
    const result = await attemptHandshake({
      game_server_password: PASSWORD,
      auth: { uid: UID, password: PASSWORD.slice(0, -1) },
    });
    expect(result.connected).toBe(false);
    expect(result.authMiddlewareRan).toBe(false);
  });

  test("rejects a connection that supplies an empty password", async () => {
    const result = await attemptHandshake({
      game_server_password: PASSWORD,
      auth: { uid: UID, password: "" },
    });
    expect(result.connected).toBe(false);
    expect(result.authMiddlewareRan).toBe(false);
  });

  test("accepts a connection that supplies the correct password", async () => {
    const result = await attemptHandshake({
      game_server_password: PASSWORD,
      auth: { uid: UID, password: PASSWORD },
    });
    expect(result.connected).toBe(true);
    expect(result.error).toBeNull();
    expect(result.authMiddlewareRan).toBe(true);
  });

  test("accepts a connection that supplies the correct password in the header", async () => {
    const result = await attemptHandshake({
      game_server_password: PASSWORD,
      auth: { uid: UID },
      headers: { [GAME_SERVER_PASSWORD_HEADER]: PASSWORD },
    });
    expect(result.connected).toBe(true);
    expect(result.authMiddlewareRan).toBe(true);
  });

  test("accepts a passwordless connection when no password is configured", async () => {
    const result = await attemptHandshake({
      game_server_password: null,
      auth: { uid: UID },
    });
    expect(result.connected).toBe(true);
    expect(result.authMiddlewareRan).toBe(true);
  });

  test("ignores a stray password when no password is configured", async () => {
    const result = await attemptHandshake({
      game_server_password: null,
      auth: { uid: UID, password: "whatever" },
    });
    expect(result.connected).toBe(true);
  });
});

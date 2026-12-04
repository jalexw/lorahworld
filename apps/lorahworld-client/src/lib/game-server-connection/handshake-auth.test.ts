import { afterEach, beforeEach, describe, expect, spyOn, test, type Mock } from "bun:test";
import { CLIENT_VERSION_HANDSHAKE_FIELD } from "@lorahworld/common/ClientVersion";
import type { GameServerHandshakeAuthPayload } from "../GameServerHandshakeAuth";
import { createHandshakeAuth, type IHandshakeAuthOpts } from "./handshake-auth";

const UID = "22222222-2222-2222-2222-222222222222" as const;

/** Run the handshake callback once and wait for what it hands Socket.IO. */
function handshake(opts: IHandshakeAuthOpts): Promise<GameServerHandshakeAuthPayload> {
  return new Promise((resolve): void => createHandshakeAuth(opts)(resolve));
}

describe("createHandshakeAuth", () => {
  let warn: Mock<typeof console.warn>;
  let error: Mock<typeof console.error>;
  beforeEach((): void => {
    warn = spyOn(console, "warn").mockImplementation((): void => {});
    error = spyOn(console, "error").mockImplementation((): void => {});
  });
  afterEach((): void => {
    warn.mockRestore();
    error.mockRestore();
  });

  test("hands over the self-declared uid in insecure dev mode, with a warning", async () => {
    const payload = await handshake({
      auth: { insecure_dev_uid: UID },
      game_server_password: undefined,
      debug: false,
      client_version: null,
    });
    expect(payload).toEqual({ uid: UID });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  test("hands over a fresh access token with the password and the client's version", async () => {
    const payload = await handshake({
      auth: async (): Promise<string> => "some.jwt",
      game_server_password: " hunter2 ",
      debug: false,
      client_version: "1.2.3",
    });
    expect(payload).toEqual({
      token: "some.jwt",
      password: "hunter2",
      [CLIENT_VERSION_HANDSHAKE_FIELD]: "1.2.3",
    });
  });

  test("asks for a new token on every connection", async () => {
    let issued = 0;
    const auth = createHandshakeAuth({
      auth: async (): Promise<string> => `token-${++issued}`,
      game_server_password: undefined,
      debug: false,
      client_version: null,
    });
    const first = await new Promise((resolve): void => auth(resolve));
    const second = await new Promise((resolve): void => auth(resolve));
    expect(first).toEqual({ token: "token-1" });
    expect(second).toEqual({ token: "token-2" });
  });

  test("still completes the handshake with an empty token when none could be had", async () => {
    const payload = await handshake({
      auth: async (): Promise<string> => {
        throw new Error("signed out");
      },
      game_server_password: undefined,
      debug: false,
      client_version: null,
    });
    expect(payload).toEqual({ token: "" });
    expect(error).toHaveBeenCalledTimes(1);
  });
});

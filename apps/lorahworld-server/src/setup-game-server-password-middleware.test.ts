import { describe, expect, test } from "bun:test";
import setupGameServerPasswordMiddleware, {
  extractPresentedPassword,
  GAME_SERVER_PASSWORD_HEADER,
} from "./setup-game-server-password-middleware";
import type { LorahworldServer } from "@/lorahworld-server";

const PASSWORD = "correct-horse-battery-staple" as const;

type Middleware = (socket: unknown, next: (err?: Error) => void) => void;

/** Records every middleware registered via `server.use(...)`. */
function fakeServer(): { server: LorahworldServer; middlewares: Middleware[] } {
  const middlewares: Middleware[] = [];
  const server = {
    use: (mw: Middleware): void => {
      middlewares.push(mw);
    },
  } as unknown as LorahworldServer;
  return { server, middlewares };
}

function captureMiddleware(game_server_password: string | null): Middleware {
  const { server, middlewares } = fakeServer();
  const registered: boolean = setupGameServerPasswordMiddleware({
    server,
    game_server_password,
  });
  if (!registered || !middlewares[0]) {
    throw new Error("middleware was not registered");
  }
  return middlewares[0];
}

function fakeSocket(opts: {
  auth?: Record<string, unknown>;
  headers?: Record<string, string | string[]>;
}): {
  id: string;
  data: { uid?: string };
  handshake: { auth: unknown; headers: Record<string, string | string[]> };
} {
  return {
    id: "socket-1",
    data: {},
    handshake: { auth: opts.auth ?? {}, headers: opts.headers ?? {} },
  };
}

/** Run the middleware against a socket and report how it decided. */
function run(
  mw: Middleware,
  socket: ReturnType<typeof fakeSocket>,
): { called: boolean; err: Error | undefined } {
  let called = false;
  let err: Error | undefined;
  mw(socket, (e) => {
    called = true;
    err = e;
  });
  return { called, err };
}

describe("setupGameServerPasswordMiddleware", () => {
  describe("when no password is configured", () => {
    test.each([null, ""])(
      "registers no middleware for %p (server stays open)",
      (game_server_password) => {
        const { server, middlewares } = fakeServer();
        const registered = setupGameServerPasswordMiddleware({
          server,
          game_server_password,
        });
        expect(registered).toBe(false);
        expect(middlewares).toHaveLength(0);
      },
    );
  });

  describe("when a password is configured", () => {
    test("registers exactly one middleware", () => {
      const { server, middlewares } = fakeServer();
      const registered = setupGameServerPasswordMiddleware({
        server,
        game_server_password: PASSWORD,
      });
      expect(registered).toBe(true);
      expect(middlewares).toHaveLength(1);
    });

    test("accepts a socket presenting the correct password in the handshake auth payload", () => {
      const mw = captureMiddleware(PASSWORD);
      const { called, err } = run(mw, fakeSocket({ auth: { password: PASSWORD } }));
      expect(called).toBe(true);
      expect(err).toBeUndefined();
    });

    test("accepts the correct password alongside the other handshake auth fields", () => {
      const mw = captureMiddleware(PASSWORD);
      const { err } = run(
        mw,
        fakeSocket({
          auth: {
            token: "some.jwt",
            uid: "22222222-2222-2222-2222-222222222222",
            password: PASSWORD,
          },
        }),
      );
      expect(err).toBeUndefined();
    });

    test("accepts the correct password presented in the header", () => {
      const mw = captureMiddleware(PASSWORD);
      const { err } = run(
        mw,
        fakeSocket({ headers: { [GAME_SERVER_PASSWORD_HEADER]: PASSWORD } }),
      );
      expect(err).toBeUndefined();
    });

    test("rejects a socket that supplies no password at all", () => {
      const mw = captureMiddleware(PASSWORD);
      const { called, err } = run(mw, fakeSocket({}));
      expect(called).toBe(true);
      expect(err).toBeInstanceOf(Error);
      expect(err?.message).toMatch(/password required/);
    });

    test("rejects a socket that authenticates but supplies no password", () => {
      const mw = captureMiddleware(PASSWORD);
      const { err } = run(mw, fakeSocket({ auth: { token: "valid.jwt" } }));
      expect(err).toBeInstanceOf(Error);
    });

    test.each([
      ["a completely different password", "hunter2"],
      ["a prefix of the password", PASSWORD.slice(0, -1)],
      ["the password with an extra character", `${PASSWORD}x`],
      ["a differently cased password", PASSWORD.toUpperCase()],
      ["a whitespace-padded password", ` ${PASSWORD} `],
      ["an empty password", ""],
    ])("rejects a socket supplying %s", (_description, password) => {
      const mw = captureMiddleware(PASSWORD);
      const { called, err } = run(mw, fakeSocket({ auth: { password } }));
      expect(called).toBe(true);
      expect(err).toBeInstanceOf(Error);
    });

    test("rejects the wrong password presented in the header", () => {
      const mw = captureMiddleware(PASSWORD);
      const { err } = run(
        mw,
        fakeSocket({ headers: { [GAME_SERVER_PASSWORD_HEADER]: "hunter2" } }),
      );
      expect(err).toBeInstanceOf(Error);
    });

    test.each([42, null, true, {}, ["array"]])(
      "rejects a non-string password (%p)",
      (password) => {
        const mw = captureMiddleware(PASSWORD);
        const { err } = run(mw, fakeSocket({ auth: { password } }));
        expect(err).toBeInstanceOf(Error);
      },
    );

    test("rejects a handshake with no auth payload object", () => {
      const mw = captureMiddleware(PASSWORD);
      const socket = fakeSocket({});
      socket.handshake.auth = undefined;
      const { err } = run(mw, socket);
      expect(err).toBeInstanceOf(Error);
    });

    test("never binds an identity to socket.data (that is the auth middleware's job)", () => {
      const mw = captureMiddleware(PASSWORD);
      const socket = fakeSocket({ auth: { password: PASSWORD } });
      run(mw, socket);
      expect(socket.data.uid).toBeUndefined();
    });

    test("does not echo the configured password in its rejection message", () => {
      const mw = captureMiddleware(PASSWORD);
      const { err } = run(mw, fakeSocket({ auth: { password: "hunter2" } }));
      expect(err?.message).not.toContain(PASSWORD);
    });
  });
});

describe("extractPresentedPassword", () => {
  test("prefers the handshake auth payload over the header", () => {
    expect(extractPresentedPassword({ password: "from-auth" }, "from-header")).toBe(
      "from-auth",
    );
  });

  test("falls back to the header when the auth payload has no password", () => {
    expect(extractPresentedPassword({ token: "jwt" }, "from-header")).toBe(
      "from-header",
    );
  });

  test("falls back to the header when the auth payload password is not a string", () => {
    expect(extractPresentedPassword({ password: 42 }, "from-header")).toBe(
      "from-header",
    );
  });

  test("takes the first value of a repeated header", () => {
    expect(extractPresentedPassword({}, ["first", "second"])).toBe("first");
  });

  test.each([undefined, null, "not-an-object", 42])(
    "returns null for a %p handshake auth payload with no header",
    (handshakeAuth) => {
      expect(extractPresentedPassword(handshakeAuth, undefined)).toBeNull();
    },
  );

  test("returns an empty presented password rather than null", () => {
    // An empty string is a supplied-but-wrong password, not a missing one, so
    // it must still reach the constant-time comparison.
    expect(extractPresentedPassword({ password: "" }, undefined)).toBe("");
  });
});

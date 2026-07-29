import { describe, expect, test } from "bun:test";
import setupInsecureDevAuthMiddleware from "./setup-insecure-dev-auth-middleware";
import type { LorahworldServer } from "@/lorahworld-server";
import type { SchemaVaultsAppEnvironment } from "@schemavaults/auth-server-sdk";

const VALID_UUID = "22222222-2222-2222-2222-222222222222" as const;

type Middleware = (socket: unknown, next: (err?: Error) => void) => void;

/** Captures the middleware registered via `server.use(...)`. */
function captureMiddleware(
  environment: SchemaVaultsAppEnvironment = "development",
): Middleware {
  let captured: Middleware | undefined;
  const server = {
    use: (mw: Middleware): void => {
      captured = mw;
    },
  } as unknown as LorahworldServer;
  setupInsecureDevAuthMiddleware({ server, environment });
  if (!captured) {
    throw new Error("middleware was not registered");
  }
  return captured;
}

function fakeSocket(opts: {
  auth?: Record<string, unknown>;
}): { id: string; data: { uid?: string }; handshake: { auth: unknown } } {
  return {
    id: "socket-1",
    data: {},
    handshake: { auth: opts.auth ?? {} },
  };
}

describe("setupInsecureDevAuthMiddleware", () => {
  test("binds a valid self-declared uid to socket.data", () => {
    const mw = captureMiddleware();
    const socket = fakeSocket({ auth: { uid: VALID_UUID } });
    let err: Error | undefined = new Error("not called");
    mw(socket, (e) => {
      err = e;
    });
    expect(err).toBeUndefined();
    expect(socket.data.uid).toBe(VALID_UUID);
  });

  test("rejects a socket with no uid", () => {
    const mw = captureMiddleware();
    const socket = fakeSocket({ auth: {} });
    let err: Error | undefined;
    mw(socket, (e) => {
      err = e;
    });
    expect(err).toBeInstanceOf(Error);
    expect(socket.data.uid).toBeUndefined();
  });

  test("rejects a uid that is not a UUID", () => {
    const mw = captureMiddleware();
    const socket = fakeSocket({ auth: { uid: "not-a-uuid" } });
    let err: Error | undefined;
    mw(socket, (e) => {
      err = e;
    });
    expect(err).toBeInstanceOf(Error);
    expect(socket.data.uid).toBeUndefined();
  });

  test("rejects a non-string uid", () => {
    const mw = captureMiddleware();
    const socket = fakeSocket({ auth: { uid: 42 } });
    let err: Error | undefined;
    mw(socket, (e) => {
      err = e;
    });
    expect(err).toBeInstanceOf(Error);
    expect(socket.data.uid).toBeUndefined();
  });

  test("rejects a token-only handshake (this mode is uid-only)", () => {
    const mw = captureMiddleware();
    const socket = fakeSocket({ auth: { token: "some.jwt" } });
    let err: Error | undefined;
    mw(socket, (e) => {
      err = e;
    });
    expect(err).toBeInstanceOf(Error);
    expect(socket.data.uid).toBeUndefined();
  });

  test("also registers and binds uids in the 'test' environment", () => {
    const mw = captureMiddleware("test");
    const socket = fakeSocket({ auth: { uid: VALID_UUID } });
    let err: Error | undefined = new Error("not called");
    mw(socket, (e) => {
      err = e;
    });
    expect(err).toBeUndefined();
    expect(socket.data.uid).toBe(VALID_UUID);
  });

  test.each(["production", "staging"] as const)(
    "throws (and never registers) in the '%s' environment",
    (environment) => {
      let used = false;
      const server = {
        use: (): void => {
          used = true;
        },
      } as unknown as LorahworldServer;
      expect(() =>
        setupInsecureDevAuthMiddleware({ server, environment }),
      ).toThrow();
      expect(used).toBe(false);
    },
  );

  test("throws when NODE_ENV is production in the development environment", () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      let used = false;
      const server = {
        use: (): void => {
          used = true;
        },
      } as unknown as LorahworldServer;
      expect(() =>
        setupInsecureDevAuthMiddleware({ server, environment: "development" }),
      ).toThrow();
      expect(used).toBe(false);
    } finally {
      process.env.NODE_ENV = originalNodeEnv;
    }
  });

  test("does not throw with NODE_ENV=production in the 'test' environment (compiled test deployments)", () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      const mw = captureMiddleware("test");
      const socket = fakeSocket({ auth: { uid: VALID_UUID } });
      let err: Error | undefined = new Error("not called");
      mw(socket, (e) => {
        err = e;
      });
      expect(err).toBeUndefined();
      expect(socket.data.uid).toBe(VALID_UUID);
    } finally {
      process.env.NODE_ENV = originalNodeEnv;
    }
  });
});

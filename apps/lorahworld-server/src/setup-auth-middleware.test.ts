import { describe, expect, test } from "bun:test";
import setupAuthMiddleware from "./setup-auth-middleware";
import type { LorahworldServer } from "@/lorahworld-server";
import type {
  ApiServerId,
  IRouteGuard,
  RouteGuardFactory,
  UserData,
} from "@schemavaults/auth-server-sdk";

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const API_SERVER_ID = "11111111-1111-1111-1111-111111111111" as ApiServerId;
const USER: UserData = {
  uid: "22222222-2222-2222-2222-222222222222",
  sub: "22222222-2222-2222-2222-222222222222",
  email: "player@example.com",
  created_at: 0,
};

type Middleware = (socket: unknown, next: (err?: Error) => void) => void;

function fakeFactory(guard: IRouteGuard | null): RouteGuardFactory {
  return {
    createGuardFromAuthHeader: (): Promise<IRouteGuard> =>
      guard
        ? Promise.resolve(guard)
        : Promise.reject(new Error("verification blew up")),
  } as unknown as RouteGuardFactory;
}

/** Captures the middleware registered via `server.use(...)`. */
function captureMiddleware(route_guard_factory: RouteGuardFactory): Middleware {
  let captured: Middleware | undefined;
  const server = {
    use: (mw: Middleware): void => {
      captured = mw;
    },
  } as unknown as LorahworldServer;
  setupAuthMiddleware({ server, route_guard_factory, api_server_id: API_SERVER_ID });
  if (!captured) {
    throw new Error("middleware was not registered");
  }
  return captured;
}

function fakeSocket(opts: {
  auth?: Record<string, unknown>;
  headers?: Record<string, string>;
}): { id: string; data: { uid?: string }; handshake: { auth: unknown; headers: Record<string, string> } } {
  return {
    id: "socket-1",
    data: {},
    handshake: { auth: opts.auth ?? {}, headers: opts.headers ?? {} },
  };
}

describe("setupAuthMiddleware", () => {
  test("rejects a socket with no token", async () => {
    const mw = captureMiddleware(fakeFactory({ isAccessAllowed: () => true, user: USER, scope: "openid profile" }));
    const socket = fakeSocket({});
    let err: Error | undefined;
    mw(socket, (e) => {
      err = e;
    });
    await flush();
    expect(err).toBeInstanceOf(Error);
    expect(socket.data.uid).toBeUndefined();
  });

  test("rejects a socket whose token fails validation", async () => {
    const mw = captureMiddleware(fakeFactory({ isAccessAllowed: () => false, user: null, scope: "openid profile" }));
    const socket = fakeSocket({ auth: { token: "bad.jwt" } });
    let err: Error | undefined;
    let called = false;
    mw(socket, (e) => {
      called = true;
      err = e;
    });
    await flush();
    expect(called).toBe(true);
    expect(err).toBeInstanceOf(Error);
    expect(socket.data.uid).toBeUndefined();
  });

  test("rejects (without throwing) when token verification errors", async () => {
    const mw = captureMiddleware(fakeFactory(null));
    const socket = fakeSocket({ auth: { token: "explosive.jwt" } });
    let err: Error | undefined;
    mw(socket, (e) => {
      err = e;
    });
    await flush();
    expect(err).toBeInstanceOf(Error);
    expect(socket.data.uid).toBeUndefined();
  });

  test("binds the authenticated uid to socket.data on success", async () => {
    const mw = captureMiddleware(fakeFactory({ isAccessAllowed: () => true, user: USER, scope: "openid profile" }));
    const socket = fakeSocket({ auth: { token: "good.jwt" } });
    let err: Error | undefined = new Error("not called");
    mw(socket, (e) => {
      err = e;
    });
    await flush();
    expect(err).toBeUndefined();
    expect(socket.data.uid).toBe(USER.uid);
  });

  test("accepts a token supplied via the Authorization handshake header", async () => {
    const mw = captureMiddleware(fakeFactory({ isAccessAllowed: () => true, user: USER, scope: "openid profile" }));
    const socket = fakeSocket({ headers: { authorization: "Bearer good.jwt" } });
    let err: Error | undefined = new Error("not called");
    mw(socket, (e) => {
      err = e;
    });
    await flush();
    expect(err).toBeUndefined();
    expect(socket.data.uid).toBe(USER.uid);
  });
});

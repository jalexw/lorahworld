import { describe, expect, test } from "bun:test";
import {
  CLIENT_VERSION_REFUSED,
  parseClientVersionRefusal,
} from "@lorahworld/common/ClientVersion";
import setupClientVersionMiddleware, {
  createClientVersionRefusalError,
  decideClientVersion,
} from "./setup-client-version-middleware";
import type LorahworldServer from "@/lorahworld-server";

type Middleware = (socket: unknown, next: (err?: Error) => void) => void;

function captureMiddleware(accepted_client_versions: string | null): Middleware {
  const middlewares: Middleware[] = [];
  const server = {
    use: (mw: Middleware): void => {
      middlewares.push(mw);
    },
  } as unknown as LorahworldServer;
  setupClientVersionMiddleware({ server, accepted_client_versions });
  if (middlewares.length !== 1 || !middlewares[0]) {
    throw new Error("expected exactly one middleware");
  }
  return middlewares[0];
}

function run(mw: Middleware, auth: unknown): Error | undefined | "not called" {
  let result: Error | undefined | "not called" = "not called";
  mw({ id: "socket-1", data: {}, handshake: { auth, headers: {} } }, (e?: Error): void => {
    result = e;
  });
  return result;
}

describe("decideClientVersion", () => {
  test("with no range set, every client is accepted — even one with no version", () => {
    expect(decideClientVersion(null, null)).toEqual({ accepted: true });
    expect(decideClientVersion("0.0.1", null)).toEqual({ accepted: true });
    expect(decideClientVersion("not a version", null)).toEqual({ accepted: true });
  });

  test("accepts the versions in the range", () => {
    expect(decideClientVersion("0.0.39", ">=0.0.39")).toEqual({ accepted: true });
    expect(decideClientVersion("0.1.4", ">=0.0.39 <0.2.0")).toEqual({ accepted: true });
    expect(decideClientVersion("0.0.39", "0.0.39 || >=0.1.0")).toEqual({ accepted: true });
  });

  test("refuses the versions outside it, older or newer", () => {
    expect(decideClientVersion("0.0.38", ">=0.0.39")).toEqual({
      accepted: false,
      refusal: {
        code: CLIENT_VERSION_REFUSED,
        client_version: "0.0.38",
        accepted_client_versions: ">=0.0.39",
      },
    });
    expect(decideClientVersion("0.2.0", ">=0.0.39 <0.2.0").accepted).toBe(false);
  });

  test("once a range is set, a client that presents no version is refused", () => {
    expect(decideClientVersion(null, ">=0.0.1")).toEqual({
      accepted: false,
      refusal: {
        code: CLIENT_VERSION_REFUSED,
        client_version: null,
        accepted_client_versions: ">=0.0.1",
      },
    });
    expect(decideClientVersion(null, "*").accepted).toBe(false);
  });

  test("a version that is not a version is refused, never compared loosely", () => {
    for (const version of ["latest", "0.0", "v", "0.0.39.1", "<0.0.39"]) {
      expect(decideClientVersion(version, "*").accepted).toBe(false);
    }
  });

  test("prerelease builds are compared like any other version", () => {
    expect(decideClientVersion("0.1.0-beta.1", ">=0.0.39").accepted).toBe(true);
    expect(decideClientVersion("0.0.39-beta.1", ">=0.0.39").accepted).toBe(false);
  });
});

describe("createClientVersionRefusalError", () => {
  test("carries a readable message and the refusal as its data", () => {
    const error = createClientVersionRefusalError({
      code: CLIENT_VERSION_REFUSED,
      client_version: "0.0.38",
      accepted_client_versions: ">=0.0.39",
    });
    expect(error.message).toContain(">=0.0.39");
    expect(parseClientVersionRefusal((error as Error & { data: unknown }).data)).toEqual({
      code: CLIENT_VERSION_REFUSED,
      client_version: "0.0.38",
      accepted_client_versions: ">=0.0.39",
    });
  });
});

describe("setupClientVersionMiddleware", () => {
  test("lets every socket through when no range is set", () => {
    const mw = captureMiddleware(null);
    expect(run(mw, { token: "a.b.c" })).toBeUndefined();
    expect(run(mw, { token: "a.b.c", client_version: "0.0.1" })).toBeUndefined();
  });

  test("refuses a socket outside the range, with the refusal as the error's data", () => {
    const mw = captureMiddleware(">=0.0.39");
    expect(run(mw, { token: "a.b.c", client_version: "0.0.39" })).toBeUndefined();
    const refused = run(mw, { token: "a.b.c", client_version: "0.0.38" });
    expect(refused).toBeInstanceOf(Error);
    expect(parseClientVersionRefusal((refused as Error & { data: unknown }).data)?.client_version).toBe(
      "0.0.38",
    );
    expect(run(mw, { token: "a.b.c" })).toBeInstanceOf(Error);
  });
});

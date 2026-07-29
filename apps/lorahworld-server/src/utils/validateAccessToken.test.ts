import { describe, expect, test } from "bun:test";
import validateAccessToken from "./validateAccessToken";
import type {
  ApiServerId,
  IRouteGuard,
  RouteGuardFactory,
  UserData,
} from "@schemavaults/auth-server-sdk";

const API_SERVER_ID = "11111111-1111-1111-1111-111111111111" as ApiServerId;
const USER: UserData = {
  uid: "22222222-2222-2222-2222-222222222222",
  sub: "22222222-2222-2222-2222-222222222222",
  email: "player@example.com",
  created_at: 0,
};

/** A RouteGuardFactory stub that records calls and returns a canned guard. */
function fakeFactory(guard: IRouteGuard): {
  factory: RouteGuardFactory;
  calls: { type: string; header: string | null; audience: string }[];
} {
  const calls: { type: string; header: string | null; audience: string }[] = [];
  const factory = {
    createGuardFromAuthHeader: (
      type: string,
      header: string | null,
      audience: string,
    ): Promise<IRouteGuard> => {
      calls.push({ type, header, audience });
      return Promise.resolve(guard);
    },
  } as unknown as RouteGuardFactory;
  return { factory, calls };
}

describe("validateAccessToken", () => {
  test("returns null without ever verifying when the header is missing", async () => {
    const { factory, calls } = fakeFactory({
      isAccessAllowed: () => true,
      user: USER,
      scope: "openid profile"
    });
    expect(await validateAccessToken(factory, null, API_SERVER_ID)).toBeNull();
    expect(calls).toHaveLength(0);
  });

  test("returns null for a header without the Bearer prefix", async () => {
    const { factory, calls } = fakeFactory({
      isAccessAllowed: () => true,
      user: USER,
      scope: "openid profile"
    });
    expect(
      await validateAccessToken(factory, "Basic abc123", API_SERVER_ID),
    ).toBeNull();
    expect(calls).toHaveLength(0);
  });

  test("returns null when the guard disallows access", async () => {
    const { factory } = fakeFactory({ isAccessAllowed: () => false, user: USER, scope: "openid profile" });
    expect(
      await validateAccessToken(factory, "Bearer good.jwt", API_SERVER_ID),
    ).toBeNull();
  });

  test("returns null when the guard yields no user", async () => {
    const { factory } = fakeFactory({ isAccessAllowed: () => true, user: null, scope: "openid profile" });
    expect(
      await validateAccessToken(factory, "Bearer good.jwt", API_SERVER_ID),
    ).toBeNull();
  });

  test("returns the user and forwards the audience when allowed", async () => {
    const { factory, calls } = fakeFactory({
      isAccessAllowed: () => true,
      user: USER,
      scope: "openid profile"
    });
    const user = await validateAccessToken(
      factory,
      "Bearer good.jwt",
      API_SERVER_ID,
    );
    expect(user).toEqual(USER);
    expect(calls).toEqual([
      { type: "authenticated", header: "Bearer good.jwt", audience: API_SERVER_ID },
    ]);
  });
});

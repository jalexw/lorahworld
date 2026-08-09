import { beforeEach, describe, expect, test } from "bun:test";
import useRememberedGameServerPasswordsStore from "./useRememberedGameServerPasswordsStore";
import { lookupRememberedGameServerPassword } from "@/lib/RememberedGameServerPasswords";

const LOCAL_SERVER = "http://localhost:4269" as const;
const OTHER_SERVER = "https://play.lorahworld.com" as const;

beforeEach(() => {
  useRememberedGameServerPasswordsStore.setState({ passwords: {} });
});

function remembered(game_server_url: string): string | undefined {
  return lookupRememberedGameServerPassword(
    useRememberedGameServerPasswordsStore.getState().passwords,
    game_server_url,
  );
}

describe("useRememberedGameServerPasswordsStore", () => {
  test("starts with nothing remembered", () => {
    expect(
      useRememberedGameServerPasswordsStore.getState().passwords,
    ).toEqual({});
  });

  test("remembers a password per server", () => {
    const { rememberPassword } =
      useRememberedGameServerPasswordsStore.getState();
    rememberPassword(LOCAL_SERVER, "hunter2");
    rememberPassword(OTHER_SERVER, "swordfish");

    expect(remembered(LOCAL_SERVER)).toBe("hunter2");
    expect(remembered(OTHER_SERVER)).toBe("swordfish");
  });

  test("remembering a blank password forgets the entry instead", () => {
    const { rememberPassword } =
      useRememberedGameServerPasswordsStore.getState();
    rememberPassword(LOCAL_SERVER, "hunter2");
    rememberPassword(LOCAL_SERVER, "");

    expect(remembered(LOCAL_SERVER)).toBeUndefined();
  });

  test("forgets one server without disturbing the others", () => {
    const { rememberPassword, forgetPassword } =
      useRememberedGameServerPasswordsStore.getState();
    rememberPassword(LOCAL_SERVER, "hunter2");
    rememberPassword(OTHER_SERVER, "swordfish");

    forgetPassword(LOCAL_SERVER);

    expect(remembered(LOCAL_SERVER)).toBeUndefined();
    expect(remembered(OTHER_SERVER)).toBe("swordfish");
  });

  test("clearRememberedPasswords empties the map", () => {
    const { rememberPassword, clearRememberedPasswords } =
      useRememberedGameServerPasswordsStore.getState();
    rememberPassword(LOCAL_SERVER, "hunter2");
    rememberPassword(OTHER_SERVER, "swordfish");

    clearRememberedPasswords();

    expect(
      useRememberedGameServerPasswordsStore.getState().passwords,
    ).toEqual({});
  });
});

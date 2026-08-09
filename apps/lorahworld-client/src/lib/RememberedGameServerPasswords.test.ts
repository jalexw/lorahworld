import { describe, expect, test } from "bun:test";
import {
  forgetGameServerPassword,
  lookupRememberedGameServerPassword,
  normalizeGameServerUrlKey,
  rememberGameServerPassword,
  resolveGameServerPasswordAutofill,
  type RememberedGameServerPasswords,
} from "./RememberedGameServerPasswords";

const LOCAL_SERVER = "http://localhost:4269" as const;
const OTHER_SERVER = "https://play.lorahworld.com" as const;

describe("normalizeGameServerUrlKey", () => {
  test("keys equivalent spellings of one server identically", () => {
    const key = normalizeGameServerUrlKey(LOCAL_SERVER);
    expect(key).toBeDefined();
    expect(normalizeGameServerUrlKey(`${LOCAL_SERVER}/`)).toBe(key!);
    expect(normalizeGameServerUrlKey("http://LOCALHOST:4269")).toBe(key!);
    expect(normalizeGameServerUrlKey(`  ${LOCAL_SERVER}  `)).toBe(key!);
  });

  test("keeps a path prefix but drops its trailing slash", () => {
    expect(normalizeGameServerUrlKey("https://example.com/game/")).toBe(
      "https://example.com/game",
    );
  });

  test("distinguishes different hosts, ports, and schemes", () => {
    const keys = new Set([
      normalizeGameServerUrlKey(LOCAL_SERVER),
      normalizeGameServerUrlKey("http://localhost:4270"),
      normalizeGameServerUrlKey("https://localhost:4269"),
      normalizeGameServerUrlKey(OTHER_SERVER),
    ]);
    expect(keys.size).toBe(4);
  });

  test("returns undefined for blank or unparseable input", () => {
    expect(normalizeGameServerUrlKey("")).toBeUndefined();
    expect(normalizeGameServerUrlKey("   ")).toBeUndefined();
    expect(normalizeGameServerUrlKey("http://")).toBeUndefined();
    expect(normalizeGameServerUrlKey("not-a-url")).toBeUndefined();
  });
});

describe("rememberGameServerPassword", () => {
  test("stores a password under the normalized url key", () => {
    const passwords = rememberGameServerPassword({}, LOCAL_SERVER, "hunter2");
    expect(lookupRememberedGameServerPassword(passwords, LOCAL_SERVER)).toBe(
      "hunter2",
    );
    expect(
      lookupRememberedGameServerPassword(passwords, `${LOCAL_SERVER}/`),
    ).toBe("hunter2");
  });

  test("does not mutate the map it is given", () => {
    const before: RememberedGameServerPasswords = {};
    const after = rememberGameServerPassword(before, LOCAL_SERVER, "hunter2");
    expect(before).toEqual({});
    expect(after).not.toBe(before);
  });

  test("trims the password, matching what the handshake sends", () => {
    const passwords = rememberGameServerPassword(
      {},
      LOCAL_SERVER,
      "  hunter2  ",
    );
    expect(lookupRememberedGameServerPassword(passwords, LOCAL_SERVER)).toBe(
      "hunter2",
    );
  });

  test("forgets the entry when the password is blank or missing", () => {
    const passwords = rememberGameServerPassword({}, LOCAL_SERVER, "hunter2");
    expect(
      lookupRememberedGameServerPassword(
        rememberGameServerPassword(passwords, LOCAL_SERVER, ""),
        LOCAL_SERVER,
      ),
    ).toBeUndefined();
    expect(
      lookupRememberedGameServerPassword(
        rememberGameServerPassword(passwords, LOCAL_SERVER, "   "),
        LOCAL_SERVER,
      ),
    ).toBeUndefined();
    expect(
      lookupRememberedGameServerPassword(
        rememberGameServerPassword(passwords, LOCAL_SERVER, undefined),
        LOCAL_SERVER,
      ),
    ).toBeUndefined();
  });

  test("overwrites the password remembered for the same server", () => {
    let passwords = rememberGameServerPassword({}, LOCAL_SERVER, "hunter2");
    passwords = rememberGameServerPassword(passwords, LOCAL_SERVER, "hunter3");
    expect(lookupRememberedGameServerPassword(passwords, LOCAL_SERVER)).toBe(
      "hunter3",
    );
    expect(Object.keys(passwords)).toHaveLength(1);
  });

  test("keeps other servers' passwords", () => {
    let passwords = rememberGameServerPassword({}, LOCAL_SERVER, "hunter2");
    passwords = rememberGameServerPassword(passwords, OTHER_SERVER, "swordfish");
    expect(lookupRememberedGameServerPassword(passwords, LOCAL_SERVER)).toBe(
      "hunter2",
    );
    expect(lookupRememberedGameServerPassword(passwords, OTHER_SERVER)).toBe(
      "swordfish",
    );
  });

  test("ignores an unparseable url", () => {
    const before: RememberedGameServerPasswords = {};
    expect(rememberGameServerPassword(before, "not-a-url", "hunter2")).toBe(
      before,
    );
  });
});

describe("forgetGameServerPassword", () => {
  test("removes only the named server's entry", () => {
    let passwords = rememberGameServerPassword({}, LOCAL_SERVER, "hunter2");
    passwords = rememberGameServerPassword(passwords, OTHER_SERVER, "swordfish");

    const forgotten = forgetGameServerPassword(passwords, `${LOCAL_SERVER}/`);
    expect(
      lookupRememberedGameServerPassword(forgotten, LOCAL_SERVER),
    ).toBeUndefined();
    expect(lookupRememberedGameServerPassword(forgotten, OTHER_SERVER)).toBe(
      "swordfish",
    );
  });

  test("does not mutate the map it is given", () => {
    const before = rememberGameServerPassword({}, LOCAL_SERVER, "hunter2");
    const after = forgetGameServerPassword(before, LOCAL_SERVER);
    expect(lookupRememberedGameServerPassword(before, LOCAL_SERVER)).toBe(
      "hunter2",
    );
    expect(after).not.toBe(before);
  });

  test("is a no-op for a server with nothing remembered", () => {
    const before = rememberGameServerPassword({}, LOCAL_SERVER, "hunter2");
    expect(forgetGameServerPassword(before, OTHER_SERVER)).toBe(before);
    expect(forgetGameServerPassword(before, "not-a-url")).toBe(before);
  });
});

describe("lookupRememberedGameServerPassword", () => {
  test("returns undefined when nothing is remembered", () => {
    expect(
      lookupRememberedGameServerPassword({}, LOCAL_SERVER),
    ).toBeUndefined();
  });

  test("treats a persisted blank entry as nothing remembered", () => {
    const key: string = normalizeGameServerUrlKey(LOCAL_SERVER)!;
    expect(
      lookupRememberedGameServerPassword({ [key]: "" }, LOCAL_SERVER),
    ).toBeUndefined();
  });

  test("returns undefined for an unparseable url", () => {
    const passwords = rememberGameServerPassword({}, LOCAL_SERVER, "hunter2");
    expect(
      lookupRememberedGameServerPassword(passwords, "not-a-url"),
    ).toBeUndefined();
  });
});

describe("resolveGameServerPasswordAutofill", () => {
  test("fills an empty field from the remembered password and checks the box", () => {
    expect(
      resolveGameServerPasswordAutofill({
        remembered_password: "hunter2",
        current_password: "",
        autofilled_password: undefined,
      }),
    ).toEqual({ password: "hunter2", remember: true });
  });

  test("replaces a previous server's auto-filled password", () => {
    expect(
      resolveGameServerPasswordAutofill({
        remembered_password: "swordfish",
        current_password: "hunter2",
        autofilled_password: "hunter2",
      }),
    ).toEqual({ password: "swordfish", remember: true });
  });

  test("leaves a hand-typed password alone", () => {
    expect(
      resolveGameServerPasswordAutofill({
        remembered_password: "hunter2",
        current_password: "typed-by-hand",
        autofilled_password: undefined,
      }),
    ).toBeUndefined();
  });

  test("changes nothing when the field already holds the remembered password", () => {
    expect(
      resolveGameServerPasswordAutofill({
        remembered_password: "hunter2",
        current_password: "hunter2",
        autofilled_password: "hunter2",
      }),
    ).toBeUndefined();
  });

  test("clears an auto-filled password when the new server has none remembered", () => {
    expect(
      resolveGameServerPasswordAutofill({
        remembered_password: undefined,
        current_password: "hunter2",
        autofilled_password: "hunter2",
      }),
    ).toEqual({ password: "", remember: false });
  });

  test("never clears a hand-typed password", () => {
    expect(
      resolveGameServerPasswordAutofill({
        remembered_password: undefined,
        current_password: "typed-by-hand",
        autofilled_password: "hunter2",
      }),
    ).toBeUndefined();
  });

  test("does nothing for an empty field with nothing remembered", () => {
    expect(
      resolveGameServerPasswordAutofill({
        remembered_password: undefined,
        current_password: "",
        autofilled_password: undefined,
      }),
    ).toBeUndefined();
  });
});

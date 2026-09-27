import { describe, expect, test } from "bun:test";
import { resolveActiveUserAdmin } from "./resolveActiveUserAdmin";

const ME = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

describe("resolveActiveUserAdmin", () => {
  test("is unknown until the player list arrives", () => {
    expect(resolveActiveUserAdmin(null, ME)).toBeNull();
  });

  test("reads the active user's own entry", () => {
    expect(
      resolveActiveUserAdmin(
        [
          { uid: OTHER, is_admin: false },
          { uid: ME, is_admin: true },
        ],
        ME,
      ),
    ).toBe(true);
    expect(
      resolveActiveUserAdmin([{ uid: OTHER, is_admin: true }, { uid: ME, is_admin: false }], ME),
    ).toBe(false);
  });

  test("is not an admin when missing from the list", () => {
    expect(resolveActiveUserAdmin([{ uid: OTHER, is_admin: true }], ME)).toBe(false);
  });
});

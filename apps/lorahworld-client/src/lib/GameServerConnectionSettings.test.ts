import { describe, expect, test } from "bun:test";
import { gameServerConnectionSettingsFormSchema } from "./GameServerConnectionSettings";

const VALID_UUID = "22222222-2222-2222-2222-222222222222" as const;

describe("gameServerConnectionSettingsFormSchema", () => {
  test("accepts a valid url, password, and player uid", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      game_server_password: "",
      uid: VALID_UUID,
    });
    expect(parsed.success).toBe(true);
  });

  test("accepts a missing password (optional field)", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      uid: VALID_UUID,
    });
    expect(parsed.success).toBe(true);
  });

  test("rejects a missing uid", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      game_server_password: "",
    });
    expect(parsed.success).toBe(false);
  });

  test("rejects a uid that is not a UUID", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      uid: "not-a-uuid",
    });
    expect(parsed.success).toBe(false);
  });

  test("rejects an invalid game server url", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "not-a-url",
      uid: VALID_UUID,
    });
    expect(parsed.success).toBe(false);
  });

  test("defaults debug to false when absent (pre-existing persisted settings)", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      uid: VALID_UUID,
    });
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.debug).toBe(false);
  });

  test("accepts an explicit debug flag", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      uid: VALID_UUID,
      debug: true,
    });
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.debug).toBe(true);
  });

  test("rejects a non-boolean debug flag", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      uid: VALID_UUID,
      debug: "yes",
    });
    expect(parsed.success).toBe(false);
  });

  test("defaults remember_password to false when absent (pre-existing persisted settings)", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      uid: VALID_UUID,
    });
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.remember_password).toBe(false);
  });

  test("accepts an explicit remember_password flag", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      game_server_password: "hunter2",
      uid: VALID_UUID,
      remember_password: true,
    });
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.remember_password).toBe(true);
  });

  test("rejects a non-boolean remember_password flag", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      uid: VALID_UUID,
      remember_password: "yes",
    });
    expect(parsed.success).toBe(false);
  });

  test("still rejects unknown keys (strict schema)", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      uid: VALID_UUID,
      unknown_key: "nope",
    });
    expect(parsed.success).toBe(false);
  });
});

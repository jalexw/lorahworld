import { describe, expect, test } from "bun:test";
import { gameServerConnectionSettingsFormSchema } from "./GameServerConnectionSettings";

const VALID_UUID = "22222222-2222-2222-2222-222222222222" as const;

describe("gameServerConnectionSettingsFormSchema", () => {
  test("accepts a legacy persisted blob without the dev identity keys", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      game_server_password: "",
    });
    expect(parsed.success).toBe(true);
  });

  test("accepts a uuid dev_uid and a valid dev_username", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      dev_uid: VALID_UUID,
      dev_username: "DevPlayer",
    });
    expect(parsed.success).toBe(true);
  });

  test("accepts empty strings for the dev identity fields (form defaults)", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      dev_uid: "",
      dev_username: "",
    });
    expect(parsed.success).toBe(true);
  });

  test("rejects a dev_uid that is not a UUID", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      dev_uid: "not-a-uuid",
    });
    expect(parsed.success).toBe(false);
  });

  test("rejects a dev_username shorter than 3 characters", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      dev_uid: VALID_UUID,
      dev_username: "ab",
    });
    expect(parsed.success).toBe(false);
  });

  test("still rejects unknown keys (strict schema)", () => {
    const parsed = gameServerConnectionSettingsFormSchema.safeParse({
      game_server_url: "http://localhost:4269",
      unknown_key: "nope",
    });
    expect(parsed.success).toBe(false);
  });
});

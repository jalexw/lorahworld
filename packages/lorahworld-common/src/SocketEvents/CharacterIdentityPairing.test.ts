import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { createAnnouncePlayerJoinedServerEventSchema } from "./AnnouncePlayerJoinedServerEvent";
import { createAnnounceServerPlayerListEventSchema } from "./AnnounceServerPlayerListEvent";
import { DefaultCharacterAppearance } from "@/player";

const joinedServerSchema = createAnnouncePlayerJoinedServerEventSchema(z);
const serverPlayerListSchema = createAnnounceServerPlayerListEventSchema(z);

const UID = "22222222-2222-2222-2222-222222222222" as const;
const CHARACTER_ID = "44444444-4444-4444-4444-444444444444" as const;
const CHARACTER_NAME = "player_one" as const;

describe("playerJoinedServer character identity pairing", () => {
  test("accepts a player with neither a character id nor a character name", () => {
    const parsed = joinedServerSchema.safeParse({
      type: "playerJoinedServer",
      uid: UID,
    });
    expect(parsed.success).toBe(true);
  });

  test("accepts a player with both a character id and a character name", () => {
    const parsed = joinedServerSchema.safeParse({
      type: "playerJoinedServer",
      uid: UID,
      character_id: CHARACTER_ID,
      character_name: CHARACTER_NAME,
    });
    expect(parsed.success).toBe(true);
  });

  test("rejects a character id without a character name", () => {
    const parsed = joinedServerSchema.safeParse({
      type: "playerJoinedServer",
      uid: UID,
      character_id: CHARACTER_ID,
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) {
      throw new Error("expected the parse to fail");
    }
    expect(parsed.error.issues[0]!.path).toEqual(["character_name"]);
  });

  test("rejects a character name without a character id", () => {
    const parsed = joinedServerSchema.safeParse({
      type: "playerJoinedServer",
      uid: UID,
      character_name: CHARACTER_NAME,
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) {
      throw new Error("expected the parse to fail");
    }
    expect(parsed.error.issues[0]!.path).toEqual(["character_id"]);
  });

  test("an explicitly undefined half is treated as absent, not as a pair", () => {
    const parsed = joinedServerSchema.safeParse({
      type: "playerJoinedServer",
      uid: UID,
      character_id: CHARACTER_ID,
      character_name: undefined,
    });
    expect(parsed.success).toBe(false);
  });
});

describe("serverPlayerList character identity pairing", () => {
  test("accepts players with every half set or none of them", () => {
    const parsed = serverPlayerListSchema.safeParse({
      type: "serverPlayerList",
      server_timestamp: 1,
      players: [
        { uid: UID, is_admin: false },
        {
          uid: "33333333-3333-3333-3333-333333333333",
          character_id: CHARACTER_ID,
          character_name: CHARACTER_NAME,
          character_appearance: DefaultCharacterAppearance,
          is_admin: true,
        },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  test("rejects a listed player with a character but no appearance to draw", () => {
    const parsed = serverPlayerListSchema.safeParse({
      type: "serverPlayerList",
      server_timestamp: 1,
      players: [
        {
          uid: UID,
          character_id: CHARACTER_ID,
          character_name: CHARACTER_NAME,
          is_admin: false,
        },
      ],
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) {
      throw new Error("expected the parse to fail");
    }
    expect(parsed.error.issues[0]!.path).toEqual([
      "players",
      0,
      "character_appearance",
    ]);
  });

  test("rejects a listed player with an appearance but no character", () => {
    const parsed = serverPlayerListSchema.safeParse({
      type: "serverPlayerList",
      server_timestamp: 1,
      players: [
        {
          uid: UID,
          character_appearance: DefaultCharacterAppearance,
          is_admin: false,
        },
      ],
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) {
      throw new Error("expected the parse to fail");
    }
    expect(parsed.error.issues[0]!.path).toEqual([
      "players",
      0,
      "character_id",
    ]);
  });

  test("rejects a listed player with a character id but no character name", () => {
    const parsed = serverPlayerListSchema.safeParse({
      type: "serverPlayerList",
      server_timestamp: 1,
      players: [{ uid: UID, character_id: CHARACTER_ID, is_admin: false }],
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) {
      throw new Error("expected the parse to fail");
    }
    // The issue points at the offending entry's missing field.
    expect(parsed.error.issues[0]!.path).toEqual([
      "players",
      0,
      "character_name",
    ]);
  });

  test("rejects a listed player with a character name but no character id", () => {
    const parsed = serverPlayerListSchema.safeParse({
      type: "serverPlayerList",
      server_timestamp: 1,
      players: [
        {
          uid: UID,
          character_id: CHARACTER_ID,
          character_name: CHARACTER_NAME,
          character_appearance: DefaultCharacterAppearance,
          is_admin: false,
        },
        {
          uid: "33333333-3333-3333-3333-333333333333",
          character_name: "second_player",
          is_admin: false,
        },
      ],
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) {
      throw new Error("expected the parse to fail");
    }
    expect(parsed.error.issues[0]!.path).toEqual([
      "players",
      1,
      "character_id",
    ]);
  });
});

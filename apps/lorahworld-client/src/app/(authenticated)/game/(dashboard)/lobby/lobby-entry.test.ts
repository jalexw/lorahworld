import { describe, expect, test } from "bun:test";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import type { Character } from "@/lib/Character";
import { resolveLobbyEntry } from "./lobby-entry";

const character: Character = {
  character_id: "3d5f1a8e-1d1e-4b5e-9c1c-6f3c1a2b3c4d",
  owner_uid: "9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d",
  name: "Tester",
  appearance: DefaultCharacterAppearance,
};

describe("resolveLobbyEntry", () => {
  test("waits while the character list has not arrived", () => {
    expect(resolveLobbyEntry(null)).toBe("loading");
  });

  test("sends a player with no characters to the welcome flow", () => {
    expect(resolveLobbyEntry([])).toBe("welcome");
  });

  test("shows the lobby to a player with a character", () => {
    expect(resolveLobbyEntry([character])).toBe("lobby");
  });
});

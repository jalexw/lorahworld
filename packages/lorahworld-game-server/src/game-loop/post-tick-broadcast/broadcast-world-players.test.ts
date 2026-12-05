import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "@lorahworld/common/GameState";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import { didPlayerCountChangeThisTick, requireCharacterIdentity } from "./broadcast-world-players";

describe("didPlayerCountChangeThisTick", () => {
  test("only when someone came or went", () => {
    const none = new Set<string>();
    const one = new Set<string>(["a"]);
    expect(didPlayerCountChangeThisTick({ justJoinedPlayers: none, justRemovedPlayers: none })).toBe(false);
    expect(didPlayerCountChangeThisTick({ justJoinedPlayers: one, justRemovedPlayers: none })).toBe(true);
    expect(didPlayerCountChangeThisTick({ justJoinedPlayers: none, justRemovedPlayers: one })).toBe(true);
  });
});

describe("requireCharacterIdentity", () => {
  const state = structuredClone(LorahworldServerGameStateBuilder.defaultGameState(DEFAULT_WORLD_ID));
  state.player_character_ids = { a: "character-a" };
  state.player_character_names = { a: "Lorah" };
  state.player_appearances = { a: DefaultCharacterAppearance };

  test("who a player plays as", () => {
    expect(requireCharacterIdentity(state, "a")).toEqual({
      character_id: "character-a",
      character_name: "Lorah",
      appearance: DefaultCharacterAppearance,
    });
  });

  test("throws for a player missing any of it", () => {
    expect(() => requireCharacterIdentity(state, "b")).toThrow("character id");
    const nameless = { ...state, player_character_names: {} };
    expect(() => requireCharacterIdentity(nameless, "a")).toThrow("character name");
  });
});

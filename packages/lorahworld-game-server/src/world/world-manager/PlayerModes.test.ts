import { describe, expect, test } from "bun:test";
import { DEFAULT_GAME_MODE_ID } from "@lorahworld/common/GameModes";
import PlayerModes from "./PlayerModes";

describe("PlayerModes", () => {
  test("tells a join nothing for a player in the defaults", () => {
    const modes = new PlayerModes();
    expect(modes.isInGodMode("u")).toBe(false);
    expect(modes.gameModeOf("u")).toBe(DEFAULT_GAME_MODE_ID);
    expect(modes.joinModes("u")).toEqual({});
  });

  test("remembers god mode and a game mode until switched back", () => {
    const modes = new PlayerModes();
    modes.setGodMode("u", true);
    modes.setGameMode("u", "spectator");
    expect(modes.joinModes("u")).toEqual({ god_mode: true, game_mode: "spectator" });
    expect(modes.gameModeOf("u")).toBe("spectator");
    modes.setGodMode("u", false);
    modes.setGameMode("u", DEFAULT_GAME_MODE_ID);
    expect(modes.joinModes("u")).toEqual({});
    expect(modes.joinModes("someone else")).toEqual({});
  });
});

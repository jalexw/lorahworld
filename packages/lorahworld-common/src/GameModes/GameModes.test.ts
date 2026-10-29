import { describe, expect, it } from "bun:test";
import {
  DEFAULT_GAME_MODE_ID,
  GAME_MODES,
  gameModeIds,
  getGameModeDefinition,
  isGameModeId,
  isInputAllowedInGameMode,
  isWorldInteractionInputType,
  listGameModeDefinitions,
} from "@/GameModes";
import { isPlayerMovementMode } from "@/physics/PlayerMovementMode";

describe("the game mode registry", () => {
  it("defines every id once, under its own id, with a movement the physics knows", () => {
    expect(Object.keys(GAME_MODES).sort()).toEqual([...gameModeIds].sort());
    for (const definition of listGameModeDefinitions()) {
      expect(GAME_MODES[definition.id]).toBe(definition);
      expect(isPlayerMovementMode(definition.movement)).toBeTrue();
      expect(definition.display_name.length).toBeGreaterThan(0);
      expect(definition.description.length).toBeGreaterThan(0);
    }
  });

  it("plays survival by default, and for anything unknown", () => {
    expect(DEFAULT_GAME_MODE_ID).toBe("survival");
    expect(getGameModeDefinition(undefined).id).toBe("survival");
    expect(getGameModeDefinition("creative" as never).id).toBe("survival");
    expect(isGameModeId("creative")).toBeFalse();
  });

  it("leaves survival as the ordinary way to play", () => {
    expect(getGameModeDefinition("survival")).toMatchObject({
      movement: "walking",
      visible: true,
      tangible: true,
      interacts: true,
      invulnerable: false,
      edits_map: false,
      admin_only: false,
    });
  });

  it("makes a spectator a no-clip flier nobody sees, nothing touches and who touches nothing", () => {
    expect(getGameModeDefinition("spectator")).toMatchObject({
      movement: "noclip_flight",
      visible: false,
      tangible: false,
      interacts: false,
      invulnerable: true,
      edits_map: false,
      admin_only: false,
    });
  });

  it("makes a map editor an admin's seen, untouchable flier who edits the map and does nothing else", () => {
    expect(getGameModeDefinition("map-editor")).toMatchObject({
      movement: "noclip_flight",
      visible: true,
      tangible: false,
      interacts: false,
      invulnerable: true,
      edits_map: true,
      admin_only: true,
    });
  });

  it("lets every mode move, and only the ones that interact (or edit the map) act on the world", () => {
    const survival = getGameModeDefinition("survival");
    const spectator = getGameModeDefinition("spectator");
    const editor = getGameModeDefinition("map-editor");
    for (const mode of [survival, spectator, editor]) {
      expect(isInputAllowedInGameMode("input", mode)).toBeTrue();
      expect(isInputAllowedInGameMode("moveInventoryItem", mode)).toBeTrue();
    }
    for (const type of ["meleeAttack", "placeBlock", "startBreakingBlock", "chestTransfer"]) {
      expect(isInputAllowedInGameMode(type, survival)).toBeTrue();
      expect(isInputAllowedInGameMode(type, spectator)).toBeFalse();
    }
    expect(isInputAllowedInGameMode("placeBlock", editor)).toBeTrue();
    expect(isInputAllowedInGameMode("startBreakingBlock", editor)).toBeTrue();
    for (const type of ["meleeAttack", "castSpell", "releaseBow", "tillSoil", "chestTransfer", "dropInventoryItem", "craftItem"]) {
      expect(isInputAllowedInGameMode(type, editor)).toBeFalse();
    }
  });

  it("names the world interactions, and not moving or sorting your own things", () => {
    for (const type of ["meleeAttack", "castSpell", "placeBlock", "startBreakingBlock", "chestTransfer", "dropInventoryItem"]) {
      expect(isWorldInteractionInputType(type)).toBeTrue();
    }
    for (const type of ["input", "moveInventoryItem", "equipItem", "selectHeldItem", "stopBreakingBlock", "suicide", "spendSkillPoint"]) {
      expect(isWorldInteractionInputType(type)).toBeFalse();
    }
  });
});

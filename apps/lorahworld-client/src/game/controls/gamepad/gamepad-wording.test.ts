import { describe, expect, test } from "bun:test";
import { TUTORIAL_GAMEPAD_TOKENS } from "@lorahworld/common/Tutorial";
import { GAMEPAD_WORDING_TOKENS, gamepadUsePrompt, resolveGamepadWording } from "./gamepad-wording";

describe("resolveGamepadWording", () => {
  test("puts in each token's buttons in the pad's own names", () => {
    expect(resolveGamepadWording("Press {use} to talk, {jump} to jump.", "xbox")).toBe("Press LT to talk, A to jump.");
    expect(resolveGamepadWording("Press {use} to talk, {jump} to jump.", "playstation")).toBe(
      "Press L2 to talk, Cross to jump.",
    );
    expect(resolveGamepadWording("{map} opens the map", "nintendo")).toBe("− opens the map");
  });

  test("names a pair of buttons together", () => {
    expect(resolveGamepadWording("{hotbar}", "xbox")).toBe("LB / RB");
  });

  test("leaves an unknown token and plain braces alone", () => {
    expect(resolveGamepadWording("Press {nothing} or {}", "xbox")).toBe("Press {nothing} or {}");
  });

  test("knows every token the tutorial uses, each bound to a button", () => {
    for (const token of TUTORIAL_GAMEPAD_TOKENS) {
      expect(GAMEPAD_WORDING_TOKENS[token].length).toBeGreaterThan(0);
    }
    for (const buttons of Object.values(GAMEPAD_WORDING_TOKENS)) {
      expect(buttons.length).toBeGreaterThan(0);
    }
  });
});

describe("gamepadUsePrompt", () => {
  test("names the pad's use button for a right click or a tap of Use", () => {
    expect(gamepadUsePrompt("Right click to open", "xbox")).toBe("LT to open");
    expect(gamepadUsePrompt("Right click: Sow", "playstation")).toBe("L2: Sow");
    expect(gamepadUsePrompt("Tap Use to talk", "nintendo")).toBe("ZL to talk");
  });

  test("leaves any other prompt alone", () => {
    expect(gamepadUsePrompt("Ripe", "xbox")).toBe("Ripe");
    expect(gamepadUsePrompt("Hold Right click", "xbox")).toBe("Hold Right click");
  });
});

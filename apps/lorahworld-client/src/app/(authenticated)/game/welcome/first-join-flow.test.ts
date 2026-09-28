import { describe, expect, test } from "bun:test";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import CHARACTER_APPEARANCE_PRESETS from "@/lib/character-appearance-presets";
import {
  FIRST_JOIN_STEPS,
  INITIAL_FIRST_JOIN_FLOW_STATE,
  firstJoinFlowReducer,
  firstJoinStepIndex,
  validateCharacterName,
  type FirstJoinFlowAction,
  type FirstJoinFlowState,
} from "./first-join-flow";

function run(actions: readonly FirstJoinFlowAction[]): FirstJoinFlowState {
  return actions.reduce(firstJoinFlowReducer, INITIAL_FIRST_JOIN_FLOW_STATE);
}

const alex = CHARACTER_APPEARANCE_PRESETS[0]!;

describe("validateCharacterName", () => {
  test("accepts a name within the shared schema's bounds, trimmed", () => {
    expect(validateCharacterName("  Lorah  ")).toEqual({ ok: true, name: "Lorah" });
  });

  test("rejects a too-short name with the schema's message", () => {
    const result = validateCharacterName("ab");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain("at least 3");
    }
  });

  test("rejects a too-long name", () => {
    expect(validateCharacterName("x".repeat(33)).ok).toBe(false);
  });
});

describe("firstJoinFlowReducer", () => {
  test("starts on the name step with nothing chosen", () => {
    expect(INITIAL_FIRST_JOIN_FLOW_STATE.step).toBe("name");
    expect(INITIAL_FIRST_JOIN_FLOW_STATE.look).toBeNull();
    expect(firstJoinStepIndex("name")).toBe(0);
    expect(FIRST_JOIN_STEPS.map((step) => step.id)).toEqual([
      "name",
      "look",
      "confirm",
    ]);
  });

  test("an invalid name stays on the name step with an error", () => {
    const state = run([{ type: "setName", name: "ab" }, { type: "submitName" }]);
    expect(state.step).toBe("name");
    expect(state.nameError).not.toBeNull();
  });

  test("typing clears the error; a valid name moves on to the look step", () => {
    const errored = run([{ type: "setName", name: "ab" }, { type: "submitName" }]);
    const typed = firstJoinFlowReducer(errored, { type: "setName", name: "Abe " });
    expect(typed.nameError).toBeNull();
    const submitted = firstJoinFlowReducer(typed, { type: "submitName" });
    expect(submitted.step).toBe("look");
    expect(submitted.name).toBe("Abe");
  });

  test("cannot confirm without a look, can with a preset", () => {
    const onLook = run([{ type: "setName", name: "Lorah" }, { type: "submitName" }]);
    expect(
      firstJoinFlowReducer(onLook, { type: "continueToConfirm" }).step,
    ).toBe("look");
    const withPreset = firstJoinFlowReducer(onLook, {
      type: "choosePreset",
      preset: alex,
    });
    expect(withPreset.look).toEqual({
      kind: "preset",
      presetId: alex.id,
      label: alex.name,
      appearance: alex.appearance,
    });
    expect(
      firstJoinFlowReducer(withPreset, { type: "continueToConfirm" }).step,
    ).toBe("confirm");
  });

  test("a random roll replaces the chosen look and can be re-rolled", () => {
    const rolled = run([
      { type: "setName", name: "Lorah" },
      { type: "submitName" },
      { type: "choosePreset", preset: alex },
      { type: "rollRandomLook", appearance: DefaultCharacterAppearance },
    ]);
    expect(rolled.look?.kind).toBe("random");
    expect(rolled.look?.appearance).toBe(DefaultCharacterAppearance);
    const rerolled = firstJoinFlowReducer(rolled, {
      type: "rollRandomLook",
      appearance: alex.appearance,
    });
    expect(rerolled.look?.appearance).toBe(alex.appearance);
  });

  test("back walks the steps in reverse and stops at the first", () => {
    const confirm = run([
      { type: "setName", name: "Lorah" },
      { type: "submitName" },
      { type: "choosePreset", preset: alex },
      { type: "continueToConfirm" },
    ]);
    const look = firstJoinFlowReducer(confirm, { type: "back" });
    expect(look.step).toBe("look");
    const name = firstJoinFlowReducer(look, { type: "back" });
    expect(name.step).toBe("name");
    expect(firstJoinFlowReducer(name, { type: "back" })).toBe(name);
    // The choices survive going back.
    expect(name.name).toBe("Lorah");
    expect(name.look?.kind).toBe("preset");
  });

  test("a server rejection returns to the name step with the reason", () => {
    const confirm = run([
      { type: "setName", name: "Lorah" },
      { type: "submitName" },
      { type: "choosePreset", preset: alex },
      { type: "continueToConfirm" },
    ]);
    const rejected = firstJoinFlowReducer(confirm, {
      type: "nameRejected",
      reason: "A character named 'Lorah' already exists.",
    });
    expect(rejected.step).toBe("name");
    expect(rejected.nameError).toBe("A character named 'Lorah' already exists.");
    expect(rejected.look).toEqual(confirm.look);
  });
});

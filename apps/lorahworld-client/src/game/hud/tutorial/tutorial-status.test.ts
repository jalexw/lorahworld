import { describe, expect, test } from "bun:test";
import {
  TUTORIAL_DUMMIES_TO_DEFEAT,
  TUTORIAL_STEPS,
  getTutorialStepDefinition,
  tutorialStepIndex,
} from "@lorahworld/common/Tutorial";
import { describeTutorialStatus, wordTutorialInstruction } from "./tutorial-status";

describe("describeTutorialStatus", () => {
  test("names the step, its place in the tutorial and its directions", () => {
    const view = describeTutorialStatus({ step_id: "jump", defeated: 0 }, { kind: "keyboard" });
    expect(view.step_label).toBe(`Tutorial · Step ${tutorialStepIndex("jump") + 1} of ${TUTORIAL_STEPS.length}`);
    expect(view.title).toBe(getTutorialStepDefinition("jump").title);
    expect(view.instructions).toEqual(getTutorialStepDefinition("jump").instructions.map((line) => line.keyboard));
    expect(view.progress_label).toBeNull();
    expect(view.progress_fraction).toBeNull();
    expect(view.last).toBe(false);
  });

  test("words the directions for the touch controls on a touch screen", () => {
    const view = describeTutorialStatus({ step_id: "wake", defeated: 0 }, { kind: "touch" });
    expect(view.instructions).toEqual(getTutorialStepDefinition("wake").instructions.map((line) => line.touch));
    expect(view.instructions[0]).toContain("stick");
    expect(view.instructions.join(" ")).toContain("tap Use to talk");
  });

  test("words the directions for a gamepad, in the pad's own button names", () => {
    const xbox = describeTutorialStatus({ step_id: "wake", defeated: 0 }, { kind: "gamepad", family: "xbox" });
    expect(xbox.instructions[0]).toBe("Walk with the left stick and look around with the right stick.");
    expect(xbox.instructions.join(" ")).toContain("press LT to talk");
    expect(xbox.instructions.join(" ")).toContain("press A to answer");
    const dualsense = describeTutorialStatus({ step_id: "fight", defeated: 0 }, { kind: "gamepad", family: "playstation" });
    expect(dualsense.instructions.join(" ")).toContain("Pick what you hold with L1 / R1. Press Triangle to open your inventory.");
    expect(dualsense.instructions.join(" ")).toContain("pull R2 to swing");
    expect(dualsense.instructions.join(" ")).not.toMatch(/[{}]/);
  });

  test("a line naming no controls reads the same with a gamepad", () => {
    const line = getTutorialStepDefinition("seer").instructions[0];
    if (!line) {
      throw new Error("the seer step has directions");
    }
    expect(wordTutorialInstruction(line, { kind: "gamepad", family: "nintendo" })).toBe(line.keyboard);
  });

  test("counts the dummies knocked down on the training step, within its count", () => {
    const view = describeTutorialStatus({ step_id: "fight", defeated: 1 }, { kind: "keyboard" });
    expect(view.progress_label).toBe(`Training dummies knocked down: 1 / ${TUTORIAL_DUMMIES_TO_DEFEAT}`);
    expect(view.progress_fraction).toBeCloseTo(1 / TUTORIAL_DUMMIES_TO_DEFEAT);
    const over = describeTutorialStatus({ step_id: "fight", defeated: 99 }, { kind: "keyboard" });
    expect(over.progress_fraction).toBe(1);
  });

  test("marks the rift as the last step", () => {
    expect(describeTutorialStatus({ step_id: "rift", defeated: 0 }, { kind: "keyboard" }).last).toBe(true);
  });
});

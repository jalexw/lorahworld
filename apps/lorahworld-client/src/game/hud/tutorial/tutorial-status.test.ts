import { describe, expect, test } from "bun:test";
import {
  TUTORIAL_DUMMIES_TO_DEFEAT,
  TUTORIAL_STEPS,
  getTutorialStepDefinition,
  tutorialStepIndex,
} from "@lorahworld/common/Tutorial";
import { describeTutorialStatus } from "./tutorial-status";

describe("describeTutorialStatus", () => {
  test("names the step, its place in the tutorial and its directions", () => {
    const view = describeTutorialStatus({ step_id: "jump", defeated: 0 }, false);
    expect(view.step_label).toBe(`Tutorial · Step ${tutorialStepIndex("jump") + 1} of ${TUTORIAL_STEPS.length}`);
    expect(view.title).toBe(getTutorialStepDefinition("jump").title);
    expect(view.instructions).toEqual(getTutorialStepDefinition("jump").instructions.map((line) => line.keyboard));
    expect(view.progress_label).toBeNull();
    expect(view.progress_fraction).toBeNull();
    expect(view.last).toBe(false);
  });

  test("words the directions for the touch controls on a touch screen", () => {
    const view = describeTutorialStatus({ step_id: "wake", defeated: 0 }, true);
    expect(view.instructions).toEqual(getTutorialStepDefinition("wake").instructions.map((line) => line.touch));
    expect(view.instructions[0]).toContain("stick");
    expect(view.instructions.join(" ")).toContain("tap Use to talk");
  });

  test("counts the dummies knocked down on the training step, within its count", () => {
    const view = describeTutorialStatus({ step_id: "fight", defeated: 1 }, false);
    expect(view.progress_label).toBe(`Training dummies knocked down: 1 / ${TUTORIAL_DUMMIES_TO_DEFEAT}`);
    expect(view.progress_fraction).toBeCloseTo(1 / TUTORIAL_DUMMIES_TO_DEFEAT);
    const over = describeTutorialStatus({ step_id: "fight", defeated: 99 }, false);
    expect(over.progress_fraction).toBe(1);
  });

  test("marks the rift as the last step", () => {
    expect(describeTutorialStatus({ step_id: "rift", defeated: 0 }, false).last).toBe(true);
  });
});

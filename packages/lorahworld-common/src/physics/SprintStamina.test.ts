import { describe, expect, test } from "bun:test";
import { PHYSICS_FIXED_TIMESTEP } from "./PhysicsTimestep";
import {
  SPRINT_STAMINA_BASE_MAX,
  SPRINT_STAMINA_DRAIN_PER_SECOND,
  SPRINT_STAMINA_RECOVERY_FRACTION,
  SPRINT_STAMINA_REFILL_SECONDS,
  fullSprintStamina,
  resolveSprintStamina,
  sanitizeMaxSprintStamina,
  stepSprintStamina,
  type ISprintStamina,
} from "./SprintStamina";

const STEPS_PER_SECOND: number = Math.round(1 / PHYSICS_FIXED_TIMESTEP);

/** Run `steps` fixed steps, counting how many of them ran as a sprint. */
function run(
  start: ISprintStamina,
  steps: number,
  wantsToSprint: boolean,
  maxStamina: number = SPRINT_STAMINA_BASE_MAX,
): { stamina: ISprintStamina; sprintSteps: number } {
  let stamina: ISprintStamina = start;
  let sprintSteps = 0;
  for (let step = 0; step < steps; step++) {
    const result = stepSprintStamina(stamina, maxStamina, wantsToSprint);
    stamina = result.next;
    if (result.sprinting) sprintSteps++;
  }
  return { stamina, sprintSteps };
}

/** How many steps a sprint held from a full pool lasts before running dry. */
function sprintStepsFromFull(maxStamina: number): number {
  let stamina: ISprintStamina = fullSprintStamina(maxStamina);
  let steps = 0;
  while (!stamina.exhausted) {
    const result = stepSprintStamina(stamina, maxStamina, true);
    expect(result.sprinting).toBe(true);
    stamina = result.next;
    steps++;
  }
  return steps;
}

describe("stepSprintStamina", () => {
  test("sprinting spends stamina at the drain rate", () => {
    const { stamina, sprintSteps } = run(
      fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
      STEPS_PER_SECOND,
      true,
    );
    expect(sprintSteps).toBe(STEPS_PER_SECOND);
    expect(stamina.stamina).toBeCloseTo(
      SPRINT_STAMINA_BASE_MAX - SPRINT_STAMINA_DRAIN_PER_SECOND,
      6,
    );
    expect(stamina.exhausted).toBe(false);
  });

  test("a full pool lasts max / drain seconds of sprinting, then runs dry", () => {
    const sprintSeconds: number =
      SPRINT_STAMINA_BASE_MAX / SPRINT_STAMINA_DRAIN_PER_SECOND;
    const steps: number = sprintStepsFromFull(SPRINT_STAMINA_BASE_MAX);
    expect(Math.abs(steps - STEPS_PER_SECOND * sprintSeconds)).toBeLessThanOrEqual(1);

    // Not unlimited: holding sprint on past that sprints no further until
    // the player has recovered
    const { stamina, sprintSteps } = run(
      fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
      STEPS_PER_SECOND * (sprintSeconds + 2),
      true,
    );
    expect(sprintSteps).toBe(steps);
    expect(stamina.exhausted).toBe(true);
  });

  test("the step that spends the last of the pool is still a sprint", () => {
    const perStep: number = SPRINT_STAMINA_DRAIN_PER_SECOND * PHYSICS_FIXED_TIMESTEP;
    const last = stepSprintStamina(
      { stamina: perStep / 2, exhausted: false },
      SPRINT_STAMINA_BASE_MAX,
      true,
    );
    expect(last.sprinting).toBe(true);
    expect(last.next).toEqual({ stamina: 0, exhausted: true });
    const after = stepSprintStamina(last.next, SPRINT_STAMINA_BASE_MAX, true);
    expect(after.sprinting).toBe(false);
  });

  test("not sprinting refills an empty pool in the refill time", () => {
    const { stamina } = run(
      { stamina: 0, exhausted: false },
      STEPS_PER_SECOND * SPRINT_STAMINA_REFILL_SECONDS,
      false,
    );
    expect(stamina.stamina).toBeCloseTo(SPRINT_STAMINA_BASE_MAX, 6);
    // ...and never past the maximum
    const more = run(stamina, STEPS_PER_SECOND, false);
    expect(more.stamina.stamina).toBe(SPRINT_STAMINA_BASE_MAX);
  });

  test("an exhausted player cannot sprint until the recovery fraction is back", () => {
    const recoverySteps: number = Math.ceil(
      STEPS_PER_SECOND *
        SPRINT_STAMINA_REFILL_SECONDS *
        SPRINT_STAMINA_RECOVERY_FRACTION,
    );
    // Holding sprint while exhausted still refills, and does not sprint
    const held = run({ stamina: 0, exhausted: true }, recoverySteps - 2, true);
    expect(held.sprintSteps).toBe(0);
    expect(held.stamina.exhausted).toBe(true);
    expect(held.stamina.stamina).toBeGreaterThan(0);

    const recovered = run(held.stamina, 3, false);
    expect(recovered.stamina.exhausted).toBe(false);
    expect(stepSprintStamina(recovered.stamina, SPRINT_STAMINA_BASE_MAX, true).sprinting).toBe(true);
  });

  test("a bigger pool sprints longer but refills in the same time", () => {
    const doubled: number = SPRINT_STAMINA_BASE_MAX * 2;
    const base: number = sprintStepsFromFull(SPRINT_STAMINA_BASE_MAX);
    expect(Math.abs(sprintStepsFromFull(doubled) - base * 2)).toBeLessThanOrEqual(2);

    const refilled = run(
      { stamina: 0, exhausted: false },
      STEPS_PER_SECOND * SPRINT_STAMINA_REFILL_SECONDS,
      false,
      doubled,
    );
    expect(refilled.stamina.stamina).toBeCloseTo(doubled, 6);
  });
});

describe("resolveSprintStamina", () => {
  test("absent stamina is a full, rested pool", () => {
    expect(resolveSprintStamina(undefined, 150)).toEqual({ stamina: 150, exhausted: false });
    expect(resolveSprintStamina({}, 150)).toEqual({ stamina: 150, exhausted: false });
    expect(resolveSprintStamina({ stamina: Number.NaN }, 150).stamina).toBe(150);
  });

  test("clamps stored stamina into the current pool", () => {
    expect(resolveSprintStamina({ stamina: 200 }, 50).stamina).toBe(50);
    expect(resolveSprintStamina({ stamina: -4 }, 50).stamina).toBe(0);
    expect(resolveSprintStamina({ stamina: 10, exhausted: true }, 50)).toEqual({
      stamina: 10,
      exhausted: true,
    });
  });

  test("an unusable maximum falls back to the base pool", () => {
    expect(sanitizeMaxSprintStamina(Number.NaN)).toBe(SPRINT_STAMINA_BASE_MAX);
    expect(sanitizeMaxSprintStamina(0)).toBe(SPRINT_STAMINA_BASE_MAX);
    expect(sanitizeMaxSprintStamina(-5)).toBe(SPRINT_STAMINA_BASE_MAX);
    expect(sanitizeMaxSprintStamina(42)).toBe(42);
  });
});

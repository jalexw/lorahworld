import { describe, expect, test } from "bun:test";
import { getCharacterStandingHeight } from "@lorahworld/common/player";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import { getCharacterVisualBody, getMobVisualBody } from "./status-visual-body";

describe("status visual bodies", () => {
  test("a character's body is as tall as they stand, a slim share of it wide", () => {
    const body = getCharacterVisualBody(DefaultCharacterAppearance);
    expect(body.height).toBeCloseTo(getCharacterStandingHeight(DefaultCharacterAppearance));
    expect(body.radius).toBeGreaterThan(0.2);
    expect(body.radius).toBeLessThan(body.height / 3);
    const tall = getCharacterVisualBody({ ...DefaultCharacterAppearance, height: 2 });
    const short = getCharacterVisualBody({ ...DefaultCharacterAppearance, height: 0.5 });
    expect(tall.height).toBeGreaterThan(short.height);
  });

  test("a mob's body sits under its health bar, as wide as it is hit", () => {
    const slime = getMobVisualBody(0.7, 1.15);
    expect(slime.height).toBeCloseTo(0.9);
    expect(slime.radius).toBe(0.7);
    expect(getMobVisualBody(0.05, 0.3)).toEqual({ height: 0.4, radius: 0.2 });
  });
});

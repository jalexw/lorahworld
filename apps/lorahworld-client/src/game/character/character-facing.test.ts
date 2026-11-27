import { describe, expect, test } from "bun:test";
import { pickCharacterFacing, type ICharacterFacingInputs } from "./character-facing";

const STILL: readonly [number, number, number] = [0, 0, 0];
/** Walking along +x: a heading of π/2. */
const WALKING_EAST: readonly [number, number, number] = [3, 0, 0];

const REMOTE: ICharacterFacingInputs = {
  velocity: STILL,
  camera_yaw: null,
  aiming_bow: false,
  emote_facing_yaw: null,
};
const LOCAL: ICharacterFacingInputs = { ...REMOTE, camera_yaw: 1 };

describe("pickCharacterFacing", () => {
  test("a moving character faces the way they go", () => {
    expect(pickCharacterFacing({ ...REMOTE, velocity: WALKING_EAST })).toBeCloseTo(Math.PI / 2, 12);
    expect(pickCharacterFacing({ ...LOCAL, velocity: [0, 0, -2] })).toBeCloseTo(Math.PI, 12);
  });

  test("falling straight down is standing still", () => {
    expect(pickCharacterFacing({ ...REMOTE, velocity: [0, -9, 0] })).toBeNull();
    expect(pickCharacterFacing({ ...LOCAL, velocity: [0, -9, 0] })).toBe(1);
  });

  test("another player standing still keeps facing the way they did", () => {
    expect(pickCharacterFacing(REMOTE)).toBeNull();
  });

  test("the local player standing still faces where the camera aims", () => {
    expect(pickCharacterFacing(LOCAL)).toBe(1);
  });

  test("standing still through an emote, anyone faces the emote's way", () => {
    expect(pickCharacterFacing({ ...REMOTE, emote_facing_yaw: -2 })).toBe(-2);
    // The local player too, whichever way the camera has swung since
    expect(pickCharacterFacing({ ...LOCAL, emote_facing_yaw: -2 })).toBe(-2);
  });

  test("walking through an emote (a wave on the move) faces the way they go", () => {
    expect(
      pickCharacterFacing({ ...REMOTE, velocity: WALKING_EAST, emote_facing_yaw: -2 }),
    ).toBeCloseTo(Math.PI / 2, 12);
  });

  test("a bow up in the aim faces where it points, walking or emoting", () => {
    const aiming: ICharacterFacingInputs = { ...LOCAL, aiming_bow: true };
    expect(pickCharacterFacing({ ...aiming, velocity: WALKING_EAST })).toBe(1);
    expect(pickCharacterFacing({ ...aiming, emote_facing_yaw: -2 })).toBe(1);
  });

  test("nothing turns before the character's movement is known", () => {
    expect(pickCharacterFacing({ ...LOCAL, velocity: null, emote_facing_yaw: -2 })).toBeNull();
  });
});

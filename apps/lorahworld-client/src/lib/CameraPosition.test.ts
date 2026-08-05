import { describe, expect, test } from "bun:test";
import calculateCameraPosition, {
  FIRST_PERSON_EYE_HEIGHT,
  FIRST_PERSON_FORWARD_OFFSET,
} from "./CameraPosition";
import type { CameraSettings } from "./CameraSettings";
import Position from "./Position";
import { Degrees } from "./AngleMeasurements";

const THIRD_PERSON: CameraSettings = {
  mode: "third_person",
  distance: 17,
  yAngle: 28,
};

const FIRST_PERSON: CameraSettings = {
  mode: "first_person",
  distance: 17,
  yAngle: 28,
};

const yAngleRads = new Degrees(THIRD_PERSON.yAngle).radians;
const expectedHeight = Math.sin(yAngleRads) * THIRD_PERSON.distance;
const expectedHorizontal = Math.cos(yAngleRads) * THIRD_PERSON.distance;

describe("calculateCameraPosition (third person)", () => {
  test("hangs behind a character facing +z", () => {
    const player = new Position(3, 1, 5);
    const { position, lookTarget } = calculateCameraPosition(
      player,
      0, // facing +z
      THIRD_PERSON,
    );

    expect(position.x).toBeCloseTo(3);
    expect(position.y).toBeCloseTo(1 + expectedHeight);
    expect(position.z).toBeCloseTo(5 - expectedHorizontal);

    expect(lookTarget.x).toBeCloseTo(3);
    expect(lookTarget.y).toBeCloseTo(1);
    expect(lookTarget.z).toBeCloseTo(5);
  });

  test("swings around when the character faces -z", () => {
    const player = new Position(0, 0, 0);
    const { position } = calculateCameraPosition(player, Math.PI, THIRD_PERSON);

    expect(position.x).toBeCloseTo(0);
    expect(position.y).toBeCloseTo(expectedHeight);
    expect(position.z).toBeCloseTo(expectedHorizontal);
  });

  test("hangs west of a character facing +x", () => {
    const player = new Position(0, 0, 0);
    const { position } = calculateCameraPosition(
      player,
      Math.PI / 2,
      THIRD_PERSON,
    );

    expect(position.x).toBeCloseTo(-expectedHorizontal);
    expect(position.y).toBeCloseTo(expectedHeight);
    expect(position.z).toBeCloseTo(0);
  });

  test("stays the configured distance from the character", () => {
    const player = new Position(2, 0, -4);
    for (const yaw of [0, 0.7, Math.PI / 2, Math.PI, -2.1]) {
      const { position } = calculateCameraPosition(player, yaw, THIRD_PERSON);
      expect(position.distanceTo(player)).toBeCloseTo(THIRD_PERSON.distance);
    }
  });
});

describe("calculateCameraPosition (first person)", () => {
  test("sits at the character's eyes looking forward", () => {
    const player = new Position(3, 1, 5);
    const { position, lookTarget } = calculateCameraPosition(
      player,
      0, // facing +z
      FIRST_PERSON,
    );

    expect(position.x).toBeCloseTo(3);
    expect(position.y).toBeCloseTo(1 + FIRST_PERSON_EYE_HEIGHT);
    expect(position.z).toBeCloseTo(5 + FIRST_PERSON_FORWARD_OFFSET);

    // Looks straight ahead along +z at eye level
    expect(lookTarget.x).toBeCloseTo(position.x);
    expect(lookTarget.y).toBeCloseTo(position.y);
    expect(lookTarget.z).toBeCloseTo(position.z + 1);
  });

  test("looks the way the character is facing", () => {
    const player = new Position(0, 0, 0);
    const { position, lookTarget } = calculateCameraPosition(
      player,
      Math.PI / 2, // facing +x
      FIRST_PERSON,
    );

    expect(position.x).toBeCloseTo(FIRST_PERSON_FORWARD_OFFSET);
    expect(position.z).toBeCloseTo(0);

    expect(lookTarget.x).toBeCloseTo(position.x + 1);
    expect(lookTarget.y).toBeCloseTo(position.y);
    expect(lookTarget.z).toBeCloseTo(position.z);
  });
});

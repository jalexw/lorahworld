import { describe, expect, test } from "bun:test";
import calculateCameraPosition, {
  FIRST_PERSON_CROUCH_EYE_DROP,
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

/** The default look pitch: down at the legacy third-person elevation. */
const DEFAULT_PITCH = -new Degrees(THIRD_PERSON.yAngle).radians;

describe("calculateCameraPosition (third person)", () => {
  test("reproduces the legacy north-facing camera at the initial orientation", () => {
    const player = new Position(3, 1, 5);
    const { position, lookTarget } = calculateCameraPosition(
      player,
      { yaw: Math.PI, pitch: DEFAULT_PITCH }, // looking north, down 28 deg
      THIRD_PERSON,
    );

    const yAngleRads = new Degrees(THIRD_PERSON.yAngle).radians;
    expect(position.x).toBeCloseTo(3);
    expect(position.y).toBeCloseTo(1 + Math.sin(yAngleRads) * 17);
    expect(position.z).toBeCloseTo(5 + Math.cos(yAngleRads) * 17);

    expect(lookTarget.x).toBeCloseTo(3);
    expect(lookTarget.y).toBeCloseTo(1);
    expect(lookTarget.z).toBeCloseTo(5);
  });

  test("orbits opposite the look direction", () => {
    const player = new Position(0, 0, 0);

    // Looking east (+x): the camera hangs west of the player
    const { position } = calculateCameraPosition(
      player,
      { yaw: Math.PI / 2, pitch: DEFAULT_PITCH },
      THIRD_PERSON,
    );
    expect(position.x).toBeLessThan(0);
    expect(position.y).toBeGreaterThan(0);
    expect(position.z).toBeCloseTo(0);
  });

  test("stays the configured distance from the character", () => {
    const player = new Position(2, 0, -4);
    for (const yaw of [0, 0.7, Math.PI / 2, Math.PI, -2.1]) {
      for (const pitch of [DEFAULT_PITCH, -1.2, -0.2]) {
        const { position } = calculateCameraPosition(
          player,
          { yaw, pitch },
          THIRD_PERSON,
        );
        expect(position.distanceTo(player)).toBeCloseTo(THIRD_PERSON.distance);
      }
    }
  });

  test("clamps the pitch so the camera never drops below the character", () => {
    const player = new Position(0, 0, 0);
    // Trying to look up (positive pitch) would put the orbiting camera
    // underground; the clamp keeps it above the player.
    const { position } = calculateCameraPosition(
      player,
      { yaw: Math.PI, pitch: 0.6 },
      THIRD_PERSON,
    );
    expect(position.y).toBeGreaterThan(0);
  });
});

describe("calculateCameraPosition (first person)", () => {
  test("sits at the character's eyes looking along the yaw", () => {
    const player = new Position(3, 1, 5);
    const { position, lookTarget } = calculateCameraPosition(
      player,
      { yaw: 0, pitch: 0 }, // facing +z, level
      FIRST_PERSON,
    );

    expect(position.x).toBeCloseTo(3);
    expect(position.y).toBeCloseTo(1 + FIRST_PERSON_EYE_HEIGHT);
    expect(position.z).toBeCloseTo(5 + FIRST_PERSON_FORWARD_OFFSET);

    expect(lookTarget.x).toBeCloseTo(position.x);
    expect(lookTarget.y).toBeCloseTo(position.y);
    expect(lookTarget.z).toBeCloseTo(position.z + 1);
  });

  test("pitch tilts the look target up and down", () => {
    const player = new Position(0, 0, 0);
    const pitch = new Degrees(45).radians;
    const { position, lookTarget } = calculateCameraPosition(
      player,
      { yaw: 0, pitch },
      FIRST_PERSON,
    );

    expect(lookTarget.y - position.y).toBeCloseTo(Math.sin(pitch));
    expect(lookTarget.z - position.z).toBeCloseTo(Math.cos(pitch));

    const lookingDown = calculateCameraPosition(
      player,
      { yaw: 0, pitch: -pitch },
      FIRST_PERSON,
    );
    expect(lookingDown.lookTarget.y - lookingDown.position.y).toBeCloseTo(
      -Math.sin(pitch),
    );
  });

  test("looks the way the yaw points", () => {
    const player = new Position(0, 0, 0);
    const { position, lookTarget } = calculateCameraPosition(
      player,
      { yaw: Math.PI / 2, pitch: 0 }, // facing +x
      FIRST_PERSON,
    );

    expect(position.x).toBeCloseTo(FIRST_PERSON_FORWARD_OFFSET);
    expect(position.z).toBeCloseTo(0);

    expect(lookTarget.x).toBeCloseTo(position.x + 1);
    expect(lookTarget.y).toBeCloseTo(position.y);
    expect(lookTarget.z).toBeCloseTo(position.z);
  });

  test("drops to the crouched eye level while crouching", () => {
    const player = new Position(3, 1, 5);
    const orientation = { yaw: 0, pitch: 0 };

    const standing = calculateCameraPosition(player, orientation, FIRST_PERSON);
    const crouched = calculateCameraPosition(
      player,
      orientation,
      FIRST_PERSON,
      1,
    );

    expect(crouched.position.y).toBeCloseTo(
      standing.position.y - FIRST_PERSON_CROUCH_EYE_DROP,
    );
    // Only the eye level moves: the camera stays in front of the face and
    // keeps looking where the player is looking
    expect(crouched.position.x).toBeCloseTo(standing.position.x);
    expect(crouched.position.z).toBeCloseTo(standing.position.z);
    expect(crouched.lookTarget.y - crouched.position.y).toBeCloseTo(
      standing.lookTarget.y - standing.position.y,
    );
  });

  test("eases through the crouch instead of jumping between eye levels", () => {
    const player = new Position(0, 0, 0);
    const halfway = calculateCameraPosition(
      player,
      { yaw: 0, pitch: 0 },
      FIRST_PERSON,
      0.5,
    );

    expect(halfway.position.y).toBeCloseTo(
      FIRST_PERSON_EYE_HEIGHT - FIRST_PERSON_CROUCH_EYE_DROP / 2,
    );
  });

  test("clamps the crouch fraction to the standing and crouched extremes", () => {
    const player = new Position(0, 0, 0);
    const orientation = { yaw: 0, pitch: 0 };

    expect(
      calculateCameraPosition(player, orientation, FIRST_PERSON, -1).position.y,
    ).toBeCloseTo(FIRST_PERSON_EYE_HEIGHT);
    expect(
      calculateCameraPosition(player, orientation, FIRST_PERSON, 4).position.y,
    ).toBeCloseTo(FIRST_PERSON_EYE_HEIGHT - FIRST_PERSON_CROUCH_EYE_DROP);
  });

  test("third person ignores the crouch", () => {
    const player = new Position(3, 1, 5);
    const orientation = { yaw: 0, pitch: DEFAULT_PITCH };

    const standing = calculateCameraPosition(player, orientation, THIRD_PERSON);
    const crouched = calculateCameraPosition(
      player,
      orientation,
      THIRD_PERSON,
      1,
    );

    expect(crouched.position.y).toBeCloseTo(standing.position.y);
    expect(crouched.lookTarget.y).toBeCloseTo(standing.lookTarget.y);
  });
});

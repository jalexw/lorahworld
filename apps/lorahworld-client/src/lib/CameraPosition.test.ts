import { describe, expect, test } from "bun:test";
import { SPELL_CAST_HEIGHT } from "@lorahworld/common/Combat";
import calculateCameraPosition, {
  FIRST_PERSON_CROUCH_EYE_DROP,
  FIRST_PERSON_EYE_HEIGHT,
  FIRST_PERSON_FORWARD_OFFSET,
  THIRD_PERSON_AIM_HEIGHT,
  THIRD_PERSON_MIN_CAMERA_HEIGHT,
  THIRD_PERSON_SHOULDER_OFFSET,
} from "./CameraPosition";
import { CAMERA_PITCH_LIMITS, type CameraSettings } from "./CameraSettings";
import Position from "./Position";
import { Degrees } from "./AngleMeasurements";

const THIRD_PERSON: CameraSettings = {
  mode: "third_person",
  distance: 7,
  yAngle: 10,
};

const FIRST_PERSON: CameraSettings = {
  mode: "first_person",
  distance: 7,
  yAngle: 10,
};

/** The default look pitch: just below the horizon. */
const DEFAULT_PITCH = -new Degrees(THIRD_PERSON.yAngle).radians;

/**
 * Distance from `point` to the aim ray a cast would fly along: from the
 * caster's chest, in the direction they are looking. Zero means the point sits
 * exactly on the projectile's flight line.
 */
function distanceFromAimRay(
  point: Position,
  player: Position,
  yaw: number,
  pitch: number,
): number {
  const origin = new Position(player.x, player.y + SPELL_CAST_HEIGHT, player.z);
  const direction = new Position(
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  );
  const toPoint = point.clone().sub(origin);
  const along: number = toPoint.dot(direction);
  return toPoint.sub(direction.multiplyScalar(along)).length();
}

describe("calculateCameraPosition (third person)", () => {
  test("aims down the character's own aim ray, not at their feet", () => {
    const player = new Position(3, 1, 5);

    for (const yaw of [0, 0.7, Math.PI / 2, Math.PI, -2.1]) {
      for (const pitch of [DEFAULT_PITCH, -0.9, 0, 0.4]) {
        const { lookTarget } = calculateCameraPosition(
          player,
          { yaw, pitch },
          THIRD_PERSON,
        );
        // The crosshair (screen centre) marks a point on the line a cast
        // actually flies along, so it shows what the player is aiming at.
        expect(distanceFromAimRay(lookTarget, player, yaw, pitch)).toBeCloseTo(
          0,
        );
        // ...and it is out in front of them, not on top of them.
        expect(lookTarget.distanceTo(player)).toBeGreaterThan(
          THIRD_PERSON.distance,
        );
      }
    }
  });

  test("looks where the player looks: up aims high, down aims low", () => {
    const player = new Position(0, 0, 0);
    const lookingUp = calculateCameraPosition(
      player,
      { yaw: 0, pitch: new Degrees(30).radians },
      THIRD_PERSON,
    );
    const lookingDown = calculateCameraPosition(
      player,
      { yaw: 0, pitch: new Degrees(-30).radians },
      THIRD_PERSON,
    );

    expect(lookingUp.lookTarget.y).toBeGreaterThan(THIRD_PERSON_AIM_HEIGHT);
    expect(lookingDown.lookTarget.y).toBeLessThan(0);
  });

  test("hangs behind the character's back and off their right shoulder", () => {
    const player = new Position(0, 0, 0);

    // Looking east (+x): the camera hangs west of the player, and steps to
    // the character's right — south, which is +z here.
    const { position } = calculateCameraPosition(
      player,
      { yaw: Math.PI / 2, pitch: DEFAULT_PITCH },
      THIRD_PERSON,
    );
    expect(position.x).toBeLessThan(0);
    expect(position.y).toBeGreaterThan(0);
    expect(position.z).toBeCloseTo(THIRD_PERSON_SHOULDER_OFFSET);
  });

  test("stays the configured distance behind the aim origin", () => {
    const player = new Position(2, 0, -4);
    const aimOrigin = new Position(
      player.x,
      player.y + THIRD_PERSON_AIM_HEIGHT,
      player.z,
    );
    for (const yaw of [0, 0.7, Math.PI / 2, Math.PI, -2.1]) {
      for (const pitch of [DEFAULT_PITCH, -1.2, -0.6, 0, 0.3, 0.7]) {
        const { position } = calculateCameraPosition(
          player,
          { yaw, pitch },
          THIRD_PERSON,
        );
        // Distance behind, ignoring the sideways shoulder step
        expect(position.distanceTo(aimOrigin)).toBeCloseTo(
          Math.hypot(THIRD_PERSON.distance, THIRD_PERSON_SHOULDER_OFFSET),
        );
      }
    }
  });

  test("keeps the camera out of the ground when aiming steeply upward", () => {
    const player = new Position(0, 4, 0);
    const pitch = new Degrees(40).radians;
    const { position, lookTarget } = calculateCameraPosition(
      player,
      { yaw: Math.PI, pitch },
      THIRD_PERSON,
    );

    // Swinging the camera down behind the character would bury it; it stops
    // descending just above their feet instead...
    expect(position.y).toBeCloseTo(player.y + THIRD_PERSON_MIN_CAMERA_HEIGHT);
    // ...staying a full arm's length back rather than closing in on them...
    const aimOrigin = new Position(
      player.x,
      player.y + THIRD_PERSON_AIM_HEIGHT,
      player.z,
    );
    expect(position.distanceTo(aimOrigin)).toBeCloseTo(
      Math.hypot(THIRD_PERSON.distance, THIRD_PERSON_SHOULDER_OFFSET),
    );
    // ...and without the crosshair losing the aim ray it is marking.
    expect(
      distanceFromAimRay(lookTarget, player, Math.PI, pitch),
    ).toBeCloseTo(0);
  });

  test("clamps the pitch to the third-person limits", () => {
    const player = new Position(0, 0, 0);
    // Straight up would drop the character out of the bottom of the frame
    const steep = calculateCameraPosition(
      player,
      { yaw: Math.PI, pitch: Math.PI / 2 },
      THIRD_PERSON,
    );
    const atLimit = calculateCameraPosition(
      player,
      { yaw: Math.PI, pitch: CAMERA_PITCH_LIMITS.third_person.maxRadians },
      THIRD_PERSON,
    );
    expect(steep.lookTarget.y).toBeCloseTo(atLimit.lookTarget.y);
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

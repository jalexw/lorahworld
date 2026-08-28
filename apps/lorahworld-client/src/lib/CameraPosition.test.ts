import { describe, expect, test } from "bun:test";
import { SPELL_CAST_HEIGHT } from "@lorahworld/common/Combat";
import calculateCameraPosition, {
  FIRST_PERSON_CROUCH_EYE_DROP,
  FIRST_PERSON_EYE_HEIGHT,
  FIRST_PERSON_FORWARD_OFFSET,
  THIRD_PERSON_AIM_HEIGHT,
  THIRD_PERSON_MIN_CAMERA_HEIGHT,
} from "./CameraPosition";
import {
  CAMERA_PITCH_LIMITS,
  defaultCameraSettings,
  type CameraSettings,
} from "./CameraSettings";
import Position from "./Position";
import { Degrees } from "./AngleMeasurements";

// The default framing is what these tests exercise: the shipped defaults
// must themselves keep the crosshair honest and the character out of the
// sight line, so a changed default re-runs the whole suite against itself.
const THIRD_PERSON: CameraSettings = {
  ...defaultCameraSettings,
  mode: "third_person",
};

const FIRST_PERSON: CameraSettings = {
  ...defaultCameraSettings,
  mode: "first_person",
};

/** The default look pitch: just below the horizon. */
const DEFAULT_PITCH = -new Degrees(THIRD_PERSON.yAngle).radians;

/**
 * Distance from `point` to the aim ray a cast would fly along: from the
 * caster's chest (at their height scale), in the direction they are looking.
 * Zero means the point sits exactly on the projectile's flight line.
 */
function distanceFromAimRay(
  point: Position,
  player: Position,
  yaw: number,
  pitch: number,
  heightScale: number = 1,
): number {
  const origin = new Position(
    player.x,
    player.y + SPELL_CAST_HEIGHT * heightScale,
    player.z,
  );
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

  test("hangs behind the character, over their right shoulder", () => {
    const player = new Position(0, 0, 0);

    // Looking east (+x): the camera hangs west of the player, shifted to
    // the right of the direction they are facing (screen right when facing
    // east is +z).
    const { position } = calculateCameraPosition(
      player,
      { yaw: Math.PI / 2, pitch: DEFAULT_PITCH },
      THIRD_PERSON,
    );
    expect(position.x).toBeLessThan(0);
    expect(position.y).toBeGreaterThan(0);
    expect(position.z).toBeCloseTo(THIRD_PERSON.shoulderOffset);
  });

  test("the shoulder offset turns with the yaw, always to screen right", () => {
    const player = new Position(2, 0, -4);
    for (const yaw of [0, 0.7, Math.PI / 2, Math.PI, -2.1]) {
      const { position } = calculateCameraPosition(
        player,
        { yaw, pitch: DEFAULT_PITCH },
        THIRD_PERSON,
      );
      const toCamera = position.clone().sub(player);
      // Rightward (perpendicular to the yaw): exactly the shoulder offset...
      const right = new Position(-Math.cos(yaw), 0, Math.sin(yaw));
      expect(toCamera.dot(right)).toBeCloseTo(THIRD_PERSON.shoulderOffset);
      // ...while staying behind the character along the aim direction.
      const forward = new Position(Math.sin(yaw), 0, Math.cos(yaw));
      expect(toCamera.dot(forward)).toBeLessThan(0);
    }
  });

  test("a zero shoulder offset is the classic dead-centre follow-cam", () => {
    const player = new Position(0, 0, 0);
    const centred: CameraSettings = { ...THIRD_PERSON, shoulderOffset: 0 };
    // Looking east (+x): the camera hangs due west, neither left nor right
    // of the direction the player is facing.
    const { position } = calculateCameraPosition(
      player,
      { yaw: Math.PI / 2, pitch: DEFAULT_PITCH },
      centred,
    );
    expect(position.x).toBeLessThan(0);
    expect(position.z).toBeCloseTo(0);
  });

  test("changing the shoulder offset leaves the crosshair's aim alone", () => {
    const player = new Position(3, 1, 5);
    const orientation = { yaw: 0.7, pitch: DEFAULT_PITCH };
    const near = calculateCameraPosition(player, orientation, {
      ...THIRD_PERSON,
      shoulderOffset: 0.5,
    });
    const wide = calculateCameraPosition(player, orientation, {
      ...THIRD_PERSON,
      shoulderOffset: 3,
    });

    // The camera moves sideways...
    expect(wide.position.distanceTo(near.position)).toBeCloseTo(2.5);
    // ...but the look target stays on the aim ray, unmoved: the offset
    // reframes the shot without changing what the player hits.
    expect(wide.lookTarget.x).toBeCloseTo(near.lookTarget.x);
    expect(wide.lookTarget.y).toBeCloseTo(near.lookTarget.y);
    expect(wide.lookTarget.z).toBeCloseTo(near.lookTarget.z);
  });

  test("stays the configured distance behind its pivot", () => {
    const player = new Position(2, 0, -4);
    for (const yaw of [0, 0.7, Math.PI / 2, Math.PI, -2.1]) {
      // The boom pivots at the configured height above the character's
      // feet, shifted right by the shoulder offset like the camera itself.
      const pivot = new Position(
        player.x - Math.cos(yaw) * THIRD_PERSON.shoulderOffset,
        player.y + THIRD_PERSON.height,
        player.z + Math.sin(yaw) * THIRD_PERSON.shoulderOffset,
      );
      for (const pitch of [DEFAULT_PITCH, -1.2, -0.6, 0, 0.3, 0.7]) {
        const { position } = calculateCameraPosition(
          player,
          { yaw, pitch },
          THIRD_PERSON,
        );
        expect(position.distanceTo(pivot)).toBeCloseTo(THIRD_PERSON.distance);
      }
    }
  });

  test("the sight line to the crosshair clears the character's body", () => {
    // The widest silhouette the sight line must pass: the male build's
    // shoulder joint (0.52) plus its deltoid sphere (0.24), at the tallest
    // appearance height scale (1.2).
    const WIDEST_BODY_HALF_WIDTH = (0.52 + 0.24) * 1.2;
    const player = new Position(3, 1, 5);

    for (const yaw of [0, 0.7, Math.PI / 2, Math.PI, -2.1]) {
      for (const pitch of [DEFAULT_PITCH, 0]) {
        const { position, lookTarget } = calculateCameraPosition(
          player,
          { yaw, pitch },
          THIRD_PERSON,
        );
        // Horizontal distance from the character to the camera→crosshair
        // sight line: the crosshair must read past their shoulder, not
        // through their torso.
        const sight = new Position(
          lookTarget.x - position.x,
          0,
          lookTarget.z - position.z,
        ).normalize();
        const toPlayer = new Position(
          player.x - position.x,
          0,
          player.z - position.z,
        );
        const along: number = toPlayer.dot(sight);
        const clearance: number = toPlayer
          .sub(sight.multiplyScalar(along))
          .length();
        expect(clearance).toBeGreaterThan(WIDEST_BODY_HALF_WIDTH);
      }
    }
  });

  test("rides at the configured height while the player looks level", () => {
    const player = new Position(1, 2, 3);
    const raised: CameraSettings = { ...THIRD_PERSON, height: 5 };
    const { position } = calculateCameraPosition(
      player,
      { yaw: 0.7, pitch: 0 },
      raised,
    );
    expect(position.y).toBeCloseTo(player.y + raised.height);
  });

  test("raising the camera height leaves the crosshair's aim alone", () => {
    const player = new Position(3, 1, 5);
    const orientation = { yaw: 0.7, pitch: DEFAULT_PITCH };
    const low = calculateCameraPosition(player, orientation, THIRD_PERSON);
    const high = calculateCameraPosition(player, orientation, {
      ...THIRD_PERSON,
      height: 6,
    });

    // The camera moves up...
    expect(high.position.y).toBeGreaterThan(low.position.y);
    // ...but the look target stays on the aim ray, unmoved: the height
    // setting reframes the shot without changing what the player hits.
    expect(high.lookTarget.x).toBeCloseTo(low.lookTarget.x);
    expect(high.lookTarget.y).toBeCloseTo(low.lookTarget.y);
    expect(high.lookTarget.z).toBeCloseTo(low.lookTarget.z);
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
    // ...staying a full arm's length back rather than closing in on them
    // (measured from the boom's shoulder-shifted pivot; yaw π puts screen
    // right at +x)...
    const pivot = new Position(
      player.x + THIRD_PERSON.shoulderOffset,
      player.y + THIRD_PERSON.height,
      player.z,
    );
    expect(position.distanceTo(pivot)).toBeCloseTo(THIRD_PERSON.distance);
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

describe("calculateCameraPosition (character height)", () => {
  test("first-person eyes sit at the scaled eye level", () => {
    const player = new Position(3, 1, 5);
    for (const heightScale of [0.8, 1, 1.2]) {
      const { position } = calculateCameraPosition(
        player,
        { yaw: 0, pitch: 0 },
        FIRST_PERSON,
        0,
        heightScale,
      );
      expect(position.y).toBeCloseTo(1 + FIRST_PERSON_EYE_HEIGHT * heightScale);
      expect(position.z).toBeCloseTo(
        5 + FIRST_PERSON_FORWARD_OFFSET * heightScale,
      );
    }
  });

  test("the crouch drop scales with the character", () => {
    const player = new Position(0, 0, 0);
    const heightScale = 0.8;
    const crouched = calculateCameraPosition(
      player,
      { yaw: 0, pitch: 0 },
      FIRST_PERSON,
      1,
      heightScale,
    );
    expect(crouched.position.y).toBeCloseTo(
      (FIRST_PERSON_EYE_HEIGHT - FIRST_PERSON_CROUCH_EYE_DROP) * heightScale,
    );
  });

  test("third person keeps the crosshair on the scaled cast's flight line", () => {
    const player = new Position(3, 1, 5);
    for (const heightScale of [0.8, 1.2]) {
      for (const yaw of [0, 0.7, Math.PI]) {
        for (const pitch of [DEFAULT_PITCH, 0, 0.4]) {
          const { lookTarget } = calculateCameraPosition(
            player,
            { yaw, pitch },
            THIRD_PERSON,
            0,
            heightScale,
          );
          // The server launches this character's casts from their scaled
          // cast height, so that scaled ray is what the crosshair must mark.
          expect(
            distanceFromAimRay(lookTarget, player, yaw, pitch, heightScale),
          ).toBeCloseTo(0);
        }
      }
    }
  });

  test("the third-person camera's own placement stays the player's settings", () => {
    const player = new Position(2, 0, -4);
    const orientation = { yaw: 0.7, pitch: 0 };
    const classic = calculateCameraPosition(player, orientation, THIRD_PERSON);
    const tall = calculateCameraPosition(
      player,
      orientation,
      THIRD_PERSON,
      0,
      1.2,
    );
    // Where the camera hangs is the player's tuned framing; only what it
    // looks at follows the character's height.
    expect(tall.position.x).toBeCloseTo(classic.position.x);
    expect(tall.position.y).toBeCloseTo(classic.position.y);
    expect(tall.position.z).toBeCloseTo(classic.position.z);
  });
});

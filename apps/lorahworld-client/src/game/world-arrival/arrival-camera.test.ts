import { describe, expect, test } from "bun:test";
import calculateCameraPosition, { getCharacterCameraMetrics, type CameraPlacement } from "@/lib/CameraPosition";
import { defaultCameraSettings, type CameraViewMode } from "@/lib/CameraSettings";
import { getCameraBoomAnchor } from "@/lib/CameraClearance";
import { THIRD_PERSON_HIDE_CHARACTER_DISTANCE } from "@/lib/CameraCollision";
import Position from "@/lib/Position";
import { BASE_FIELD_OF_VIEW_DEGREES } from "@/lib/CameraFieldOfView";
import {
  ARRIVAL_CAMERA_LOOK_LIFT_RADIANS,
  ARRIVAL_CAMERA_ORBIT_RADIANS,
  ARRIVAL_CAMERA_START_DISTANCE,
  ARRIVAL_CAMERA_START_RISE,
  arrivalCameraClearance,
  arrivalViewModelRise,
  placeArrivalCamera,
} from "./arrival-camera";

const metrics = getCharacterCameraMetrics(null);
const feet = new Position(12, 30, -4);
const anchor: Position = getCameraBoomAnchor(feet, 0, metrics);

function settledFor(mode: CameraViewMode, yaw: number): CameraPlacement {
  return calculateCameraPosition(feet, { yaw, pitch: mode === "first_person" ? 0 : -0.17 }, { ...defaultCameraSettings, mode }, 0, metrics);
}

function lookDirection(placement: CameraPlacement): Position {
  return new Position(
    placement.lookTarget.x - placement.position.x,
    placement.lookTarget.y - placement.position.y,
    placement.lookTarget.z - placement.position.z,
  ).normalize() as Position;
}

describe("placeArrivalCamera", () => {
  for (const mode of ["third_person", "first_person"] as const) {
    describe(mode, () => {
      const yaw = 0.6;
      const settled = settledFor(mode, yaw);

      test("starts high behind the character, swung round", () => {
        const start = placeArrivalCamera({ settled, anchor, yaw, progress: 0, mode });
        const offset = start.position.clone().sub(anchor);
        expect(offset.y).toBeCloseTo(ARRIVAL_CAMERA_START_RISE);
        expect(Math.hypot(offset.x, offset.z)).toBeCloseTo(ARRIVAL_CAMERA_START_DISTANCE);
        // Behind the yaw, but swung off dead behind by the orbit
        const behind = Math.atan2(-Math.sin(yaw), -Math.cos(yaw));
        const bearing = Math.atan2(offset.x, offset.z);
        const turned = Math.abs(Math.atan2(Math.sin(bearing - behind), Math.cos(bearing - behind)));
        expect(turned).toBeCloseTo(ARRIVAL_CAMERA_ORBIT_RADIANS);
      });

      test("lands exactly on the player's own placement", () => {
        expect(placeArrivalCamera({ settled, anchor, yaw, progress: 1, mode })).toBe(settled);
        const almost = placeArrivalCamera({ settled, anchor, yaw, progress: 0.999, mode });
        expect(almost.position.distanceTo(settled.position)).toBeLessThan(1e-3);
        expect(lookDirection(almost).dot(lookDirection(settled))).toBeGreaterThan(0.9999);
      });

      test("moves smoothly: no jump between frames, and always comes down", () => {
        let previous = placeArrivalCamera({ settled, anchor, yaw, progress: 0, mode });
        for (let step = 1; step <= 240; step += 1) {
          const next = placeArrivalCamera({ settled, anchor, yaw, progress: step / 240, mode });
          expect(next.position.distanceTo(previous.position)).toBeLessThan(0.35);
          expect(lookDirection(next).dot(lookDirection(previous))).toBeGreaterThan(0.995);
          expect(next.position.y).toBeLessThanOrEqual(previous.position.y + 1e-9);
          previous = next;
        }
      });
    });
  }

  test("into third person, it starts watching the character, low in the view", () => {
    const yaw = 0.6;
    const start = placeArrivalCamera({ settled: settledFor("third_person", yaw), anchor, yaw, progress: 0, mode: "third_person" });
    const toCharacter = anchor.clone().sub(start.position).normalize();
    const look = lookDirection(start);
    expect(Math.acos(Math.min(1, look.dot(toCharacter)))).toBeCloseTo(ARRIVAL_CAMERA_LOOK_LIFT_RADIANS);
    expect(look.y).toBeGreaterThan(toCharacter.y);
    expect(ARRIVAL_CAMERA_LOOK_LIFT_RADIANS).toBeLessThan((BASE_FIELD_OF_VIEW_DEGREES / 2) * (Math.PI / 180));
  });

  // Coming in level through the back of the head, it would fill the frame
  test("into first person, it looks along the aim, and the head stays out of the view until the camera is at the eyes", () => {
    const settled = settledFor("first_person", 0);
    const halfView: number = (BASE_FIELD_OF_VIEW_DEGREES / 2) * (Math.PI / 180);
    const headTop = new Position(anchor.x, anchor.y + 0.7, anchor.z);
    for (let step = 0; step < 100; step += 1) {
      const at = placeArrivalCamera({ settled, anchor, yaw: 0, progress: step / 100, mode: "first_person" });
      expect(lookDirection(at).dot(lookDirection(settled))).toBeCloseTo(1);
      const distance = at.position.distanceTo(anchor);
      if (distance >= THIRD_PERSON_HIDE_CHARACTER_DISTANCE && distance < 6) {
        const toHead = headTop.clone().sub(at.position).normalize();
        expect(Math.acos(Math.min(1, toHead.dot(lookDirection(at))))).toBeGreaterThan(halfView);
      }
    }
  });

  // The character is hidden only once the camera is all but at the eyes
  test("into first person, the camera reaches the head only at the very end", () => {
    const settled = settledFor("first_person", 0);
    for (let step = 0; step <= 100; step += 1) {
      const progress = step / 100;
      const at = placeArrivalCamera({ settled, anchor, yaw: 0, progress, mode: "first_person" });
      if (at.position.distanceTo(anchor) < THIRD_PERSON_HIDE_CHARACTER_DISTANCE) {
        expect(progress).toBeGreaterThan(0.7);
      }
    }
  });
});

describe("arrivalCameraClearance", () => {
  test("clears the swoop as the third-person boom, whatever view it lands in", () => {
    expect(arrivalCameraClearance("third_person", 0.3, 0.5)).toEqual({ mode: "third_person", pivotRise: 0.5 });
    expect(arrivalCameraClearance("first_person", 0, 0.5)).toEqual({ mode: "third_person", pivotRise: 0.5 });
  });

  test("into first person the boom's elbow shrinks away, and the view's own clearing takes over on landing", () => {
    expect(arrivalCameraClearance("first_person", 0.75, 0.5).pivotRise).toBeCloseTo(0.125);
    expect(arrivalCameraClearance("first_person", 1, 0.5)).toEqual({ mode: "first_person", pivotRise: 0.5 });
  });
});

describe("arrivalViewModelRise", () => {
  test("keeps the held item out of sight until the camera lands", () => {
    expect(arrivalViewModelRise(0)).toBe(0);
    expect(arrivalViewModelRise(0.8)).toBe(0);
    expect(arrivalViewModelRise(1)).toBe(1);
  });
});

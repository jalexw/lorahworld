import { describe, expect, test } from "bun:test";
import { Object3D, Quaternion, Vector3 } from "three";
import {
  getProjectileFlightPosition,
  getProjectileFlightVelocity,
  getProjectileModelScale,
  orientProjectileGroup,
} from "./projectile-flight-transform";

describe("Projectile flight transform", () => {
  test("a straight projectile flies its velocity; one with gravity arcs down", () => {
    const straight = {
      position: [0, 1, 0] as [number, number, number],
      velocity: [0, 0, 10] as [number, number, number],
      server_timestamp: 1000,
    };
    expect(getProjectileFlightPosition(straight, 1500)).toEqual([0, 1, 5]);
    const arcing = { ...straight, gravity: 8 };
    const [, y, z] = getProjectileFlightPosition(arcing, 1500);
    expect(z).toBeCloseTo(5);
    expect(y).toBeCloseTo(1 - 0.5 * 8 * 0.25);
  });

  test("before its spawn time it sits at the start, and scale defaults to the type's own", () => {
    expect(
      getProjectileFlightPosition(
        { position: [1, 2, 3], velocity: [5, 5, 5], server_timestamp: 2000 },
        1000,
      ),
    ).toEqual([1, 2, 3]);
    expect(getProjectileModelScale({})).toBe(1);
    expect(getProjectileModelScale({ scale: 2.2 })).toBe(2.2);
  });
});

describe("Projectile flight heading", () => {
  test("the velocity bends down under gravity, and the group turns along it", () => {
    const projectile = {
      position: [0, 0, 0] as [number, number, number],
      velocity: [0, 0, 10] as [number, number, number],
      gravity: 10,
      server_timestamp: 1000,
    };
    expect(getProjectileFlightVelocity(projectile, 2000)).toEqual([0, -10, 10]);
    const group = new Object3D();
    orientProjectileGroup(group, projectile, new Vector3(0, 0, 1), 1000);
    expect(group.quaternion.angleTo(new Quaternion())).toBeCloseTo(0);
    orientProjectileGroup(group, projectile, new Vector3(0, 0, 1), 2000);
    const nose = new Vector3(0, 0, 1).applyQuaternion(group.quaternion);
    expect(nose.y).toBeCloseTo(-Math.SQRT1_2);
    expect(nose.z).toBeCloseTo(Math.SQRT1_2);
  });

  test("a projectile standing still keeps its rest orientation", () => {
    const group = new Object3D();
    orientProjectileGroup(
      group,
      { velocity: [0, 0, 0], server_timestamp: 0 },
      new Vector3(0, 0, 1),
      0,
    );
    expect(group.quaternion.angleTo(new Quaternion())).toBeCloseTo(0);
  });
});

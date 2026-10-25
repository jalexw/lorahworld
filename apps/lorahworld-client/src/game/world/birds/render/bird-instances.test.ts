import { describe, expect, it } from "bun:test";
import { BoxGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Vector3 } from "three";
import { createBirdPose, type IBirdPose } from "../bird-pose";
import {
  composeBirdMatrices,
  createBirdMatrixScratch,
  finishBirdInstances,
  writeBirdInstance,
  type IBirdKindMeshes,
} from "./bird-instances";

const HINGE = [0.1, 0.05, 0.02] as const;

function pose(overrides: Partial<IBirdPose> = {}): IBirdPose {
  return { ...createBirdPose(), ...overrides };
}

function apply(matrix: Matrix4, x: number, y: number, z: number): Vector3 {
  return new Vector3(x, y, z).applyMatrix4(matrix);
}

describe("bird instance matrices", () => {
  const s = createBirdMatrixScratch();

  it("places, heads and pitches the body", () => {
    composeBirdMatrices(pose({ x: 1, y: 2, z: 3 }), HINGE, s);
    expect(apply(s.body, 0, 0, 0).toArray()).toEqual([1, 2, 3]);
    composeBirdMatrices(pose({ yaw: Math.PI / 2 }), HINGE, s);
    const nose = apply(s.body, 0, 0, 1);
    expect(nose.x).toBeCloseTo(1);
    expect(nose.z).toBeCloseTo(0);
    composeBirdMatrices(pose({ pitch: 0.4 }), HINGE, s);
    expect(apply(s.body, 0, 0, 1).y).toBeGreaterThan(0.3);
    // Banking into a turn towards +x lowers the +x side
    composeBirdMatrices(pose({ roll: -0.5 }), HINGE, s);
    expect(apply(s.body, 1, 0, 0).y).toBeLessThan(0);
  });

  it("beats the wings at their shoulders, both up together", () => {
    composeBirdMatrices(pose({ flap: 0.6 }), HINGE, s);
    const right_tip = apply(s.right, 0.5, 0, 0);
    const left_tip = apply(s.left, -0.5, 0, 0);
    expect(right_tip.x).toBeGreaterThan(HINGE[0]);
    expect(left_tip.x).toBeLessThan(-HINGE[0]);
    expect(right_tip.y).toBeGreaterThan(HINGE[1] + 0.2);
    expect(left_tip.y).toBeCloseTo(right_tip.y);
    composeBirdMatrices(pose({ flap: -0.6 }), HINGE, s);
    expect(apply(s.right, 0.5, 0, 0).y).toBeLessThan(HINGE[1] - 0.2);
  });

  it("folds the wings back along the body when perched", () => {
    composeBirdMatrices(pose({ fold: 1 }), HINGE, s);
    const right_tip = apply(s.right, 0.5, 0, 0);
    const left_tip = apply(s.left, -0.5, 0, 0);
    expect(right_tip.z).toBeLessThan(HINGE[2] - 0.2);
    expect(left_tip.z).toBeLessThan(HINGE[2] - 0.2);
    expect(Math.abs(right_tip.x)).toBeLessThan(0.2);
  });

  it("appends birds to a kind's meshes and hides them when none are drawn", () => {
    const make = (): InstancedMesh => new InstancedMesh(new BoxGeometry(), new MeshStandardMaterial(), 4);
    const meshes: IBirdKindMeshes = { body: make(), left: make(), right: make(), hinge: HINGE, count: 0 };
    expect(writeBirdInstance(meshes, pose(), s)).toBe(true);
    expect(writeBirdInstance(meshes, pose({ scale: 0 }), s)).toBe(false);
    finishBirdInstances(meshes);
    expect(meshes.body!.count).toBe(1);
    expect(meshes.body!.visible).toBe(true);
    meshes.count = 0;
    finishBirdInstances(meshes);
    expect(meshes.left!.visible).toBe(false);
  });
});

// life-points-layer.ts
//
// One point-sprite effect's drawable: its buffer, its material and the
// `Points` object drawing them — hidden and drawing nothing until the
// effect writes some points, and never frustum-culled (the points move
// round the camera every frame; a bounding sphere computed once would cull
// them wrongly).

import { Points } from "three";
import { createLifePointsBuffer, type ILifePointsBuffer } from "./life-points-buffer";
import {
  createLifePointsMaterial,
  disposeLifePointsMaterial,
  type ILifePointsMaterialOptions,
  type LifePointsMaterial,
} from "./life-points-material";

export interface ILifePointsLayer {
  readonly buffer: ILifePointsBuffer;
  readonly material: LifePointsMaterial;
  readonly points: Points;
}

export function createLifePointsLayer(capacity: number, options: ILifePointsMaterialOptions): ILifePointsLayer {
  const buffer = createLifePointsBuffer(capacity);
  const material = createLifePointsMaterial(options);
  const points = new Points(buffer.geometry, material);
  points.frustumCulled = false;
  points.visible = false;
  return { buffer, material, points };
}

export function disposeLifePointsLayer(layer: ILifePointsLayer): void {
  layer.buffer.geometry.dispose();
  disposeLifePointsMaterial(layer.material);
}

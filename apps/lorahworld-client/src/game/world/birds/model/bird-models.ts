// bird-models.ts
//
// Every kind's model, built once from the registry and shared, and the
// birds' material. The material is deliberately an opaque, flat-shaded,
// vertex-coloured `MeshStandardMaterial` with no maps — the same shader
// program as the bushes' and the bees' instanced meshes — and the
// load-time shader warm-up draws one bird with it besides
// (`BirdShaderWarmup.tsx`), so the first flock on screen never stalls a
// frame compiling one (see the `client-performance` skill).

import { MeshStandardMaterial } from "three";
import { getBirdKindDefinition, type BirdKindId } from "../bird-kinds";
import { createBirdModel, type IBirdModel } from "./bird-geometry";

const models = new Map<BirdKindId, IBirdModel>();

/** A kind's shared model (built the first time it is asked for). */
export function getBirdModel(id: BirdKindId): IBirdModel {
  let model = models.get(id);
  if (!model) {
    model = createBirdModel(getBirdKindDefinition(id).look);
    models.set(id, model);
  }
  return model;
}

/** A fresh bird material, shared by every kind's meshes (the caller disposes it). */
export function createBirdMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.85,
  });
}

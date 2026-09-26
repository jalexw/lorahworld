// point-light-registry.ts
//
// The sources asking the scene's point light pool for a light. Each
// `<PooledPointLight>` registers one mutable source while mounted; the pool
// reads them every frame. Plain objects, so the frame loop never allocates
// per source.

import { createContext } from "react";
import { Color, Vector3, type Object3D } from "three";

/**
 * One glowing thing that would like a point light. Its owner may animate
 * `intensity` (a flicker, a fading flash) as it would a real light's.
 */
export interface IPointLightSource {
  readonly id: number;
  /** Where the light hangs: this object's world position. */
  anchor: Object3D | null;
  readonly color: Color;
  intensity: number;
  distance: number;
  decay: number;
  /** The anchor's world position, refreshed by the pool each frame. */
  readonly world_position: Vector3;
}

export interface IPointLightRegistry {
  readonly sources: ReadonlyMap<number, IPointLightSource>;
  /** A new source, not yet registered. */
  create: () => IPointLightSource;
  add: (source: IPointLightSource) => void;
  remove: (source: IPointLightSource) => void;
}

export function createPointLightRegistry(): IPointLightRegistry {
  const sources = new Map<number, IPointLightSource>();
  let nextId = 1;
  return {
    sources,
    create: (): IPointLightSource => ({
      id: nextId++,
      anchor: null,
      color: new Color(),
      intensity: 0,
      distance: 0,
      decay: 2,
      world_position: new Vector3(),
    }),
    add: (source: IPointLightSource): void => {
      sources.set(source.id, source);
    },
    remove: (source: IPointLightSource): void => {
      sources.delete(source.id);
    },
  };
}

/**
 * The game scene's pool, provided by `<PointLightPool>`. Absent in other
 * canvases (the character editor, the wiki's mob previews), where a
 * `<PooledPointLight>` falls back to a plain point light.
 */
export const PointLightPoolContext = createContext<IPointLightRegistry | null>(
  null,
);

"use client";

import {
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactElement,
  type Ref,
} from "react";
import { extend } from "@react-three/fiber";
import { Object3D, PointLight, type ColorRepresentation } from "three";
import {
  PointLightPoolContext,
  type IPointLightRegistry,
} from "./point-light-registry";

extend({ Object3D, PointLight });

/** What an owner may animate on its light, pooled or not. */
export interface IPointLightHandle {
  intensity: number;
}

export interface PooledPointLightProps {
  /** Animate the light through this, as through a `<pointLight>` ref. */
  ref?: Ref<IPointLightHandle | null>;
  position?: [number, number, number];
  color: ColorRepresentation;
  intensity: number;
  distance: number;
  decay?: number;
}

/**
 * A point light for a glowing thing — a campfire, a staff's ember, a
 * fireball, an impact flash. Inside the game scene it asks the scene's
 * `<PointLightPool>` for one of its fixed lights (see `point-light-pool.ts`
 * for why the light count must never change) and only marks where the light
 * hangs; elsewhere (the character editor, the wiki's previews) it is a plain
 * `<pointLight>`. Takes the same props as the point light it replaces.
 */
export default function PooledPointLight(
  props: PooledPointLightProps,
): ReactElement {
  const pool: IPointLightRegistry | null = useContext(PointLightPoolContext);
  if (!pool) {
    const { ref, decay = 2, ...light } = props;
    // A PointLight is a light handle; the cast only widens what the ref sees
    return <pointLight ref={ref as Ref<PointLight>} decay={decay} {...light} />;
  }
  return <PooledPointLightSource pool={pool} {...props} />;
}

function PooledPointLightSource({
  pool,
  ref,
  position,
  color,
  intensity,
  distance,
  decay = 2,
}: PooledPointLightProps & { pool: IPointLightRegistry }): ReactElement {
  const anchorRef = useRef<Object3D | null>(null);
  const source = useMemo(() => pool.create(), [pool]);
  useImperativeHandle(ref, () => source, [source]);

  useLayoutEffect(() => {
    source.color.set(color);
  }, [source, color]);
  useLayoutEffect(() => {
    source.intensity = intensity;
  }, [source, intensity]);
  useLayoutEffect(() => {
    source.distance = distance;
    source.decay = decay;
  }, [source, distance, decay]);
  useLayoutEffect(() => {
    source.anchor = anchorRef.current;
    pool.add(source);
    return (): void => {
      pool.remove(source);
      source.anchor = null;
    };
  }, [pool, source]);

  return <object3D ref={anchorRef} position={position} />;
}

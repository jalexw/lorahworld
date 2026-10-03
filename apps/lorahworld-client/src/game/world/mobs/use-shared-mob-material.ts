"use client";

import { useEffect, useMemo, type RefObject } from "react";
import { MeshStandardMaterial, type MeshStandardMaterialParameters } from "three";

/**
 * One material shared by every mesh of a many-part model (a skeleton's
 * bones, a golem's stone blocks, a spider's legs) instead of one each —
 * fewer materials to compile and upload — handed to the mob renderer
 * through `bodyMaterialRef` so the whole body flashes when it is hit.
 * The parameters are read once, when the model mounts.
 */
export function useSharedMobMaterial(
  bodyMaterialRef: RefObject<MeshStandardMaterial | null> | undefined,
  parameters: MeshStandardMaterialParameters,
): MeshStandardMaterial {
  // Built once: the parameters are a mount-time constant of the model
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const material = useMemo(() => new MeshStandardMaterial(parameters), []);
  useEffect(() => {
    if (bodyMaterialRef) {
      bodyMaterialRef.current = material;
    }
    return () => {
      if (bodyMaterialRef?.current === material) {
        bodyMaterialRef.current = null;
      }
    };
  }, [bodyMaterialRef, material]);
  useEffect(() => () => material.dispose(), [material]);
  return material;
}

export default useSharedMobMaterial;

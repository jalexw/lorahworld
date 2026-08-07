"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, Material, Mesh } from "three";

/** How long a character takes to fade in after spawning, in seconds. */
export const CHARACTER_SPAWN_FADE_IN_SECONDS = 0.75;

interface OriginalMaterialSettings {
  transparent: boolean;
  opacity: number;
}

/**
 * Fades a character model in from fully transparent when it first mounts.
 * Character models only mount once their spawn position is known (see
 * `usePlayerHasSpawned`), so mount time is spawn time.
 *
 * Materials are re-traversed every frame while the fade runs so meshes that
 * mount mid-fade (e.g. a held item) are picked up too; once the fade
 * completes every touched material is restored to its original settings and
 * the hook goes idle.
 */
export default function useCharacterSpawnFadeIn(
  modelRef: RefObject<Group | null>,
): void {
  const elapsedRef = useRef<number>(0);
  const doneRef = useRef<boolean>(false);
  const touchedRef = useRef<Map<Material, OriginalMaterialSettings>>(new Map());

  useFrame((_state, delta: number) => {
    if (doneRef.current) return;
    const model = modelRef.current;
    if (!model) return;

    elapsedRef.current += delta;
    const t = Math.min(elapsedRef.current / CHARACTER_SPAWN_FADE_IN_SECONDS, 1);
    const eased = t * t * (3 - 2 * t); // smoothstep

    const touched = touchedRef.current;
    model.traverse((obj) => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      for (const material of materials) {
        let original = touched.get(material);
        if (!original) {
          original = {
            transparent: material.transparent,
            opacity: material.opacity,
          };
          touched.set(material, original);
          material.transparent = true;
        }
        material.opacity = eased * original.opacity;
      }
    });

    if (t >= 1) {
      // Fade finished: restore materials so the character renders exactly as
      // authored (opaque materials skip the transparency render path).
      for (const [material, original] of touched) {
        material.transparent = original.transparent;
        material.opacity = original.opacity;
      }
      touched.clear();
      doneRef.current = true;
    }
  });
}

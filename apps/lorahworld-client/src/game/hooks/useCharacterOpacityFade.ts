"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, Material, Mesh } from "three";
import {
  advanceCharacterFadeProgress,
  characterFadeOpacity,
  CHARACTER_DEATH_FADE_OUT_SECONDS,
  CHARACTER_SPAWN_FADE_IN_SECONDS,
  type CharacterFadeDurations,
} from "./character-fade";

export {
  CHARACTER_DEATH_FADE_OUT_SECONDS,
  CHARACTER_SPAWN_FADE_IN_SECONDS,
} from "./character-fade";

interface OriginalMaterialSettings {
  transparent: boolean;
  opacity: number;
}

const DEFAULT_DURATIONS: CharacterFadeDurations = {
  fadeInSeconds: CHARACTER_SPAWN_FADE_IN_SECONDS,
  fadeOutSeconds: CHARACTER_DEATH_FADE_OUT_SECONDS,
};

/**
 * Fades a character model between fully transparent and fully opaque.
 *
 * The model fades in from transparent when it first mounts — character
 * models only mount once their spawn position is known (see
 * `usePlayerHasSpawned`), so mount time is spawn time — and thereafter
 * follows `visible`: a dead player's body dissolves over
 * `CHARACTER_DEATH_FADE_OUT_SECONDS` and materializes again on respawn over
 * `CHARACTER_SPAWN_FADE_IN_SECONDS`, from wherever the previous fade left
 * off if it was interrupted.
 *
 * Materials are re-traversed every frame while a fade runs so meshes that
 * mount mid-fade (e.g. a held item) are picked up too. Once a fade settles
 * fully opaque every touched material is restored to its original settings
 * (opaque materials skip the transparency render path) and the hook goes
 * idle; a fade that settles fully hidden keeps traversing so meshes that
 * mount while the body is hidden (a held item swapped by a dead player)
 * are hidden too, until the next fade-in.
 */
export default function useCharacterOpacityFade(
  modelRef: RefObject<Group | null>,
  visible: boolean,
  durations: CharacterFadeDurations = DEFAULT_DURATIONS,
): void {
  const progressRef = useRef<number>(0);
  const settledRef = useRef<boolean>(false);
  const touchedRef = useRef<Map<Material, OriginalMaterialSettings>>(new Map());
  const target: 0 | 1 = visible ? 1 : 0;

  useFrame((_state, delta: number) => {
    if (settledRef.current && target === 1 && progressRef.current === 1) return;
    const model = modelRef.current;
    if (!model) return;

    settledRef.current = false;
    progressRef.current = advanceCharacterFadeProgress(
      progressRef.current,
      target,
      delta,
      durations,
    );
    const opacity: number = characterFadeOpacity(progressRef.current);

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
        material.opacity = opacity * original.opacity;
      }
    });

    if (progressRef.current !== target) return;
    settledRef.current = true;
    if (target === 1) {
      // Fade-in finished: restore materials so the character renders exactly
      // as authored.
      for (const [material, original] of touched) {
        material.transparent = original.transparent;
        material.opacity = original.opacity;
      }
      touched.clear();
    }
  });
}

export { useCharacterOpacityFade };

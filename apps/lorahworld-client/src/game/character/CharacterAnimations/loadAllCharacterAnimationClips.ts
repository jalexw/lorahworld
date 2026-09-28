"use client";

import {
  PlayerModelShape,
  rigStyleIds,
  type RigStyleId,
} from "@lorahworld/common/player";
import type { AnimationClipConfig } from "./AnimationClipConfig";
import CHARACTER_ANIMATION_CLIP_LOADERS, { type CharacterAnimationClipId } from "./CharacterAnimationClipLoaders";
import CharacterAnimationClipsStore, {
  type TClipConfigsByRigStyle,
} from "./CharacterAnimationClipsStore";

/**
 * Load every clip, built once per rig style: the loaders are handed each
 * style's rest-pose shape, so the crouch clips' hip drop follows that
 * style's leg length (see `CharacterAnimationClipsStore`).
 */
async function loadAllCharacterAnimationClips(): Promise<CharacterAnimationClipsStore<CharacterAnimationClipId>> {
  const loaders = Object.values(CHARACTER_ANIMATION_CLIP_LOADERS);
  const entries = await Promise.all(
    rigStyleIds.map(
      async (rigStyle: RigStyleId): Promise<[RigStyleId, readonly AnimationClipConfig<CharacterAnimationClipId>[]]> => {
        const shape = new PlayerModelShape({ rigStyle });
        const clips = await Promise.all(
          loaders.map(
            async (loader): Promise<AnimationClipConfig<CharacterAnimationClipId>> => await loader(shape),
          ),
        );
        return [rigStyle, clips];
      },
    ),
  );
  return new CharacterAnimationClipsStore(
    Object.fromEntries(entries) as TClipConfigsByRigStyle<CharacterAnimationClipId>,
  );
}


export { loadAllCharacterAnimationClips, loadAllCharacterAnimationClips as default };

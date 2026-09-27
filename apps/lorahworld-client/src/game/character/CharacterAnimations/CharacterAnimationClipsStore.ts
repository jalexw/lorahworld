"use client";

import {
  DEFAULT_RIG_STYLE_ID,
  rigStyleIds,
  type RigStyleId,
} from "@lorahworld/common/player";
import type { AnimationClipConfig } from "./AnimationClipConfig";

function areAllClipIdsUnique(clips: readonly AnimationClipConfig<string>[]): boolean {
  return new Set(clips.map(c=>c.id)).size === clips.length
}

/** The configs of every clip, built per rig style (see `RIG_STYLES`). */
export type TClipConfigsByRigStyle<TClipNames extends string> = Readonly<
  Record<RigStyleId, readonly AnimationClipConfig<TClipNames>[]>
>;

/**
 * Every animation clip config, keyed by id — and, since a clip's position
 * tracks depend on the rig it plays on (the crouch clips' hip drop follows
 * the leg length), held once per rig style. A store built from one plain
 * list holds those same configs for every rig style (a test's stand-in
 * clips, say); `loadAllCharacterAnimationClips` builds the real per-rig
 * sets. Lookups default to the classic rig, which is also what the store
 * iterates (the editor's clip selector only needs ids and labels).
 */
export class CharacterAnimationClipsStore<TClipNames extends string> implements Iterable<AnimationClipConfig<TClipNames>> {
  private store: Map<RigStyleId, Map<TClipNames, AnimationClipConfig<TClipNames>>>;

  public constructor(
    clips: readonly AnimationClipConfig<TClipNames>[] | TClipConfigsByRigStyle<TClipNames>,
  ) {
    this.store = new Map();
    for (const rigStyle of rigStyleIds) {
      const configs: readonly AnimationClipConfig<TClipNames>[] = Array.isArray(clips)
        ? clips
        : (clips as TClipConfigsByRigStyle<TClipNames>)[rigStyle];
      if (!areAllClipIdsUnique(configs)) {
        throw new Error("Duplicate character animation clip ID!")
      }
      const byId = new Map<TClipNames, AnimationClipConfig<TClipNames>>();
      configs.forEach((clip): void => {
        byId.set(clip.id, clip);
      })
      this.store.set(rigStyle, byId);
    }
  }

  private forRig(rigStyle: RigStyleId): Map<TClipNames, AnimationClipConfig<TClipNames>> {
    const byId = this.store.get(rigStyle);
    if (!byId) {
      throw new Error(`No clips built for rig style '${rigStyle}'`);
    }
    return byId;
  }

  public getClipConfig(
    clip_id: TClipNames,
    rigStyle: RigStyleId = DEFAULT_RIG_STYLE_ID,
  ): AnimationClipConfig<TClipNames> {
    const clipConfig: AnimationClipConfig<TClipNames> | undefined =
      this.forRig(rigStyle).get(clip_id);
    if (!clipConfig) {
      throw new Error(`Clip not found with ID: '${clip_id}'`)
    }
    return clipConfig;
  }

  public listClipConfigs(
    rigStyle: RigStyleId = DEFAULT_RIG_STYLE_ID,
  ): readonly AnimationClipConfig<TClipNames>[] {
    return [...this.forRig(rigStyle).values()]
  }

  public [Symbol.iterator](): Iterator<AnimationClipConfig<TClipNames>> {
    return this.listClipConfigs()[Symbol.iterator]()
  }

  public get size(): number {
    return this.forRig(DEFAULT_RIG_STYLE_ID).size;
  }

  public get length(): number {
    return this.size;
  }

  public map<T>(transform: (config: AnimationClipConfig<TClipNames>) => T): readonly T[] {
    return this.listClipConfigs().map(transform);
  }

  public hasClip(clip_id: TClipNames): boolean {
    return this.forRig(DEFAULT_RIG_STYLE_ID).has(clip_id);
  }
}

export default CharacterAnimationClipsStore;

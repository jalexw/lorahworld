"use client";

import type { AnimationClipConfig } from "./AnimationClipConfig";

function areAllClipIdsUnique(clips: AnimationClipConfig<string>[]): boolean {
  return new Set(clips.map(c=>c.id)).size === clips.length
}

export class CharacterAnimationClipsStore<TClipNames extends string> implements Iterable<AnimationClipConfig<TClipNames>> {
  private store: Map<TClipNames, AnimationClipConfig<TClipNames>>;

  public constructor(clips: readonly AnimationClipConfig<TClipNames>[]) {
    if (!areAllClipIdsUnique) {
      throw new Error("Duplicate character animation clip ID!")
    }
    this.store = new Map();
    clips.forEach((clip): void => {
      this.store.set(clip.id, clip);
      return;
    })
  }

  public getClipConfig(clip_id: TClipNames): AnimationClipConfig<TClipNames> {
    function onClipNotFound(): never {
      throw new Error(`Clip not found with ID: '${clip_id}'`)
    }

    if (!this.store.has(clip_id)) {
      onClipNotFound();
    }
    const clipConfig: AnimationClipConfig<TClipNames> | undefined = this.store.get(clip_id);
    if (!clipConfig) {
      onClipNotFound();
    }
    return clipConfig;
  }

  public listClipConfigs(): readonly AnimationClipConfig<TClipNames>[] {
    return [...this.store.values()]
  }

  public [Symbol.iterator](): Iterator<AnimationClipConfig<TClipNames>> {
    return this.listClipConfigs()[Symbol.iterator]()
  }

  public get size(): number {
    return this.store.size;
  }

  public get length(): number {
    return this.store.size;
  }

  public map<T>(transform: (config: AnimationClipConfig<TClipNames>) => T): readonly T[] {
    return [...this.store.values().map(transform)];
  }

  public hasClip(clip_id: TClipNames): boolean {
    return this.store.has(clip_id);
  }
}

export default CharacterAnimationClipsStore;

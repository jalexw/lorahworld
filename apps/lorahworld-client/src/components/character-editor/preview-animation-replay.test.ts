import { describe, expect, test } from "bun:test";
// Imported by module path rather than through `@/game/character`, whose
// barrel drags the whole R3F character model into the test runtime.
import { CharacterAnimationClipsStore } from "@/game/character/CharacterAnimations/CharacterAnimationClipsStore";
import type { AnimationClipConfig } from "@/game/character/CharacterAnimations/AnimationClipConfig";
import type { CharacterAnimationClipId } from "@/game/character/CharacterAnimations/CharacterAnimationClipLoaders";
import { shouldOfferPreviewAnimationReplay } from "./preview-animation-replay";

function clip(
  id: CharacterAnimationClipId,
  loop: boolean,
): AnimationClipConfig<CharacterAnimationClipId> {
  return { id, label: id, duration: 1, loop, keyframes: [] };
}

const clips = new CharacterAnimationClipsStore<CharacterAnimationClipId>([
  clip("idle", true),
  clip("walking", true),
  clip("attacking", false),
  clip("casting", false),
]);

describe("shouldOfferPreviewAnimationReplay", () => {
  test("looping clips are not replayable", () => {
    expect(shouldOfferPreviewAnimationReplay(clips, "idle")).toBe(false);
    expect(shouldOfferPreviewAnimationReplay(clips, "walking")).toBe(false);
  });

  test("one-shot clips are replayable", () => {
    expect(shouldOfferPreviewAnimationReplay(clips, "attacking")).toBe(true);
    expect(shouldOfferPreviewAnimationReplay(clips, "casting")).toBe(true);
  });

  test("nothing is replayable before the clips have loaded", () => {
    expect(shouldOfferPreviewAnimationReplay(null, "attacking")).toBe(false);
  });

  test("nothing is replayable without a selected animation", () => {
    expect(shouldOfferPreviewAnimationReplay(clips, null)).toBe(false);
  });

  test("an animation missing from the store is not replayable", () => {
    const emptyStore = new CharacterAnimationClipsStore<CharacterAnimationClipId>(
      [],
    );
    expect(shouldOfferPreviewAnimationReplay(emptyStore, "attacking")).toBe(
      false,
    );
  });
});

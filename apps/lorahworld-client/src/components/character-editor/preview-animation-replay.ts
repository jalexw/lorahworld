import type {
  CharacterAnimationClipId,
  CharacterAnimationClipsStore,
} from "@/game/character";

/**
 * Whether the character editor should offer a "Play again" control for the
 * selected preview animation.
 *
 * Looping clips (idle, walking, ...) restart themselves forever, so replaying
 * them is meaningless. One-shot clips (`loop: false` — attack swings, spell
 * casts) clamp on their final pose when they finish, and would otherwise have
 * to be re-selected in the dropdown to be watched a second time.
 */
export function shouldOfferPreviewAnimationReplay(
  clips: CharacterAnimationClipsStore<CharacterAnimationClipId> | null,
  clip_id: CharacterAnimationClipId | null,
): boolean {
  if (!clips || !clip_id || !clips.hasClip(clip_id)) {
    // Clips are still loading, or nothing is selected yet.
    return false;
  }
  return !clips.getClipConfig(clip_id).loop;
}

export default shouldOfferPreviewAnimationReplay;

// emote-clips.ts
//
// Which animation clip each emote plays (see the clips in
// `game/character/CharacterAnimations/clips/emotes/`). Keyed by every emote
// id, so an emote added to the registry without a clip does not compile.
// A looping emote can lead in with a one-shot `intro` (sitting down before
// sitting) that plays once before the loop takes over.

import type { EmoteId } from "@lorahworld/common/Emotes";
import type { CharacterAnimationClipId } from "@/game/character/CharacterAnimations/CharacterAnimationClipLoaders";

export interface IEmoteClips {
  /** The emote's clip: played through once, or looped. */
  clip: CharacterAnimationClipId;
  /** Played once before a looping `clip` starts. */
  intro?: CharacterAnimationClipId;
}

export const EMOTE_CLIPS: Readonly<Record<EmoteId, IEmoteClips>> = {
  wave: { clip: "emote_wave" },
  bow: { clip: "emote_bow" },
  cheer: { clip: "emote_cheer" },
  clap: { clip: "emote_clap" },
  point: { clip: "emote_point" },
  shrug: { clip: "emote_shrug" },
  dance: { clip: "emote_dance" },
  sit: { intro: "emote_sit_down", clip: "emote_sit" },
};

// emote-playback.ts
//
// What a character's emote is playing at a moment (pure): its intro, its
// clip — or nothing any more, because a one-shot has played out, or because
// the character moved off. A whole-body emote (a bow, a dance, sitting) is
// broken off by walking, jumping or crouching; an upper-body one (a wave)
// plays on over whatever the legs do.

import { getEmoteDefinition, type EmoteDefinition, type EmoteId } from "@lorahworld/common/Emotes";
import type { CharacterAnimationClipId } from "@/game/character/CharacterAnimations/CharacterAnimationClipLoaders";
import { EMOTE_CLIPS, type IEmoteClips } from "./emote-clips";

/** Faster than this across the ground breaks off a whole-body emote (units/s). */
export const EMOTE_INTERRUPT_HORIZONTAL_SPEED = 0.6 as const satisfies number;
/** Rising or falling faster than this (a jump, a fall) breaks one off too. */
export const EMOTE_INTERRUPT_VERTICAL_SPEED = 1.5 as const satisfies number;

/** A character's emote, as the emote store keeps it. */
export interface IEmotePlaybackEntry {
  emote_id: EmoteId;
  /**
   * The way the performer faced as they began it (a yaw, forward =
   * (sin, 0, cos)): the character turns to it while standing still.
   */
  facing_yaw: number;
  /** performance.now() when it started. */
  started_at_ms: number;
}

/** How the character is moving right now. */
export interface IEmoteMotion {
  velocity: readonly [number, number, number] | null;
  crouching: boolean;
}

export type TEmotePlayback =
  | {
      kind: "playing";
      clip_id: CharacterAnimationClipId;
      /** When the clip started: a loop after an intro starts when the intro ends. */
      started_at_ms: number;
    }
  | { kind: "over" };

/** Whether moving like this breaks off the emote. */
export function isEmoteInterrupted(emote: EmoteDefinition, motion: IEmoteMotion): boolean {
  if (emote.upper_body) {
    return false;
  }
  if (motion.crouching) {
    return true;
  }
  const velocity = motion.velocity;
  if (!velocity) {
    return false;
  }
  return (
    Math.hypot(velocity[0], velocity[2]) > EMOTE_INTERRUPT_HORIZONTAL_SPEED ||
    Math.abs(velocity[1]) > EMOTE_INTERRUPT_VERTICAL_SPEED
  );
}

/**
 * What the emote plays at `now_ms`. `clipDuration` gives a clip's length in
 * seconds (null when the rig has not loaded it: the emote is over).
 */
export function resolveEmotePlayback(
  entry: IEmotePlaybackEntry,
  now_ms: number,
  motion: IEmoteMotion,
  clipDuration: (clip_id: CharacterAnimationClipId) => number | null,
): TEmotePlayback {
  const emote: EmoteDefinition = getEmoteDefinition(entry.emote_id);
  if (isEmoteInterrupted(emote, motion)) {
    return { kind: "over" };
  }
  const clips: IEmoteClips = EMOTE_CLIPS[entry.emote_id];
  const elapsed_ms: number = now_ms - entry.started_at_ms;
  let clip_started_at_ms: number = entry.started_at_ms;
  if (clips.intro !== undefined) {
    const intro_seconds: number | null = clipDuration(clips.intro);
    if (intro_seconds !== null) {
      const intro_ms: number = intro_seconds * 1000;
      if (elapsed_ms < intro_ms) {
        return { kind: "playing", clip_id: clips.intro, started_at_ms: entry.started_at_ms };
      }
      clip_started_at_ms = entry.started_at_ms + intro_ms;
    }
  }
  const clip_seconds: number | null = clipDuration(clips.clip);
  if (clip_seconds === null) {
    return { kind: "over" };
  }
  if (emote.playback === "once" && now_ms - clip_started_at_ms >= clip_seconds * 1000) {
    return { kind: "over" };
  }
  return { kind: "playing", clip_id: clips.clip, started_at_ms: clip_started_at_ms };
}

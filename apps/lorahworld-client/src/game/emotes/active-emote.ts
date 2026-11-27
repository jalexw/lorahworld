// active-emote.ts
//
// The emote a character's rig plays this frame, for the animation
// controller: read from the emote store, resolved against how the
// character moves (emote-playback.ts), and dropped from the store once it
// is over — or once something the character did since takes over (a
// swing, a cast, a bow drawn: the local player's combat actions). And the
// way the emote is acted out in, for the rotation controller.

import type { CharacterAnimationClipId } from "@/game/character/CharacterAnimations/CharacterAnimationClipLoaders";
import usePlayerEmotesStore from "@/stores/usePlayerEmotesStore";
import {
  resolveEmotePlayback,
  type IEmoteMotion,
  type IEmotePlaybackEntry,
  type TEmotePlayback,
} from "./emote-playback";

export interface IActiveEmoteClip {
  clipId: CharacterAnimationClipId;
  /** performance.now() the clip started, so a new start restarts it. */
  startedAtMs: number;
}

export function readActiveEmoteClip(
  uid: string,
  motion: IEmoteMotion,
  clipDuration: (clip_id: CharacterAnimationClipId) => number | null,
  /** When the character's latest combat action started (null: none). */
  combatStartedAtMs: number | null,
  now_ms: number = performance.now(),
): IActiveEmoteClip | null {
  const store = usePlayerEmotesStore.getState();
  const entry: IEmotePlaybackEntry | undefined = store.emotes[uid];
  if (!entry) {
    return null;
  }
  if (combatStartedAtMs !== null && combatStartedAtMs >= entry.started_at_ms) {
    store.stopEmote(uid, entry);
    return null;
  }
  const playback: TEmotePlayback = resolveEmotePlayback(entry, now_ms, motion, clipDuration);
  if (playback.kind === "over") {
    store.stopEmote(uid, entry);
    return null;
  }
  return { clipId: playback.clip_id, startedAtMs: playback.started_at_ms };
}

/**
 * The heading a character's emote is acted out in (the way the performer
 * faced as they began it), while it plays; null when none does.
 */
export function readEmoteFacing(uid: string): number | null {
  return usePlayerEmotesStore.getState().emotes[uid]?.facing_yaw ?? null;
}

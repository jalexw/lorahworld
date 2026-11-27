"use client";

import { create } from "zustand";
import type { EmoteId } from "@lorahworld/common/Emotes";
import type { IEmotePlaybackEntry } from "@/game/emotes/emote-playback";

/**
 * The emote each character in the world is acting out, by uid — the local
 * player's own included — and the way they face doing it, started from the
 * server's `playerEmoted` and dropped once it has played out or the
 * character moves off (the animation controller decides, every frame,
 * through `emote-playback.ts`; the rotation controller turns the character
 * to its facing meanwhile). Read from the frame loop with getState(), so an
 * emote starting never re-renders the scene. World-scoped: cleared with the
 * rest of the world's state.
 */
export interface IPlayerEmotesStore {
  emotes: Readonly<Record<string, IEmotePlaybackEntry>>;
  startEmote: (
    uid: string,
    emote_id: EmoteId,
    facing_yaw: number,
    started_at_ms?: number,
  ) => void;
  /** Stop a character's emote — only `entry`, when given (not one started since). */
  stopEmote: (uid: string, entry?: IEmotePlaybackEntry) => void;
  clearEmotes: () => void;
}

const usePlayerEmotesStore = create<IPlayerEmotesStore>((set) => ({
  emotes: {},
  startEmote: (
    uid: string,
    emote_id: EmoteId,
    facing_yaw: number,
    started_at_ms: number = performance.now(),
  ) =>
    set((state) => ({
      emotes: { ...state.emotes, [uid]: { emote_id, facing_yaw, started_at_ms } },
    })),
  stopEmote: (uid: string, entry?: IEmotePlaybackEntry) =>
    set((state) => {
      const current = state.emotes[uid];
      if (!current || (entry !== undefined && current !== entry)) {
        return state;
      }
      const emotes = { ...state.emotes };
      delete emotes[uid];
      return { emotes };
    }),
  clearEmotes: () => set({ emotes: {} }),
}));

export default usePlayerEmotesStore;

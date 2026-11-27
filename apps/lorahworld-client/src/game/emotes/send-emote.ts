// send-emote.ts
//
// The local player asking to act out an emote — the emote menu and the
// chat's commands both come here. What the server would drop anyway (an
// emote from the lobby, from the dead, from an unseen spectator, or inside
// the cooldown) is held back with a reason to show instead of being sent;
// the emote itself plays when the world announces it (`playerEmoted`),
// for the local player as for everyone.

import { EMOTE_COOLDOWN_SECONDS, type EmoteId } from "@lorahworld/common/Emotes";
import type GameServerConnection from "@/lib/GameServerConnection";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import { isPlayerDead } from "@/game/hooks/usePlayerAlive";
import { readPlayerGameMode } from "@/game/hooks/usePlayerGameMode";

export const EMOTE_REFUSALS = {
  not_in_world: "Join the game to emote.",
  dead: "You cannot emote while you are dead.",
  unseen: "Nobody can see you emote while you are unseen.",
  cooldown: "Wait a moment before your next emote.",
} as const;

export type TEmoteRefusal = keyof typeof EMOTE_REFUSALS;

export interface IEmoteAttemptState {
  in_world: boolean;
  dead: boolean;
  /** Whether the local player's game mode lets others see them. */
  visible: boolean;
  /** performance.now() of the last emote sent; null if none yet. */
  last_sent_at_ms: number | null;
  now_ms: number;
}

/** Why the emote cannot go out now, or null when it can. Pure. */
export function decideEmoteAttempt(state: IEmoteAttemptState): TEmoteRefusal | null {
  if (!state.in_world) {
    return "not_in_world";
  }
  if (state.dead) {
    return "dead";
  }
  if (!state.visible) {
    return "unseen";
  }
  if (
    state.last_sent_at_ms !== null &&
    state.now_ms - state.last_sent_at_ms < EMOTE_COOLDOWN_SECONDS * 1000
  ) {
    return "cooldown";
  }
  return null;
}

let lastSentAtMs: number | null = null;

/**
 * Forget the last emote sent, so the next goes out at once — the world keeps
 * a player's cooldown only while they are in it, so leaving it does too (see
 * clearWorldScopedStores).
 */
export function forgetLastLocalEmote(): void {
  lastSentAtMs = null;
}

/**
 * Send the local player's emote, unless it would be dropped: returns the
 * refusal's reason (for the chat to print) or null once it went out.
 */
export function sendLocalEmote(
  connection: GameServerConnection,
  uid: string,
  emote_id: EmoteId,
  now_ms: number = performance.now(),
): string | null {
  const refusal: TEmoteRefusal | null = decideEmoteAttempt({
    in_world: useJoinedWorldStore.getState().world !== null,
    dead: isPlayerDead(uid),
    visible: readPlayerGameMode(uid).visible,
    last_sent_at_ms: lastSentAtMs,
    now_ms,
  });
  if (refusal !== null) {
    return EMOTE_REFUSALS[refusal];
  }
  lastSentAtMs = now_ms;
  connection.playEmote({
    type: "playEmote",
    uid,
    emote_id,
    // Acted out facing where the player looks — on every client, theirs
    // included (see character-facing.ts)
    facing_yaw: useCameraOrientationStore.getState().yaw,
    timestamp: Date.now(),
  });
  return null;
}

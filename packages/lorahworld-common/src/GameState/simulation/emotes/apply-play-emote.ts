// apply-play-emote.ts
//
// The discrete `playEmote` input (the emote menu, the chat's `/emote`): a
// living, visible player acts out an emote, which is remembered for the
// cooldown and logged for the post-tick broadcast to announce to the world
// (`playerEmoted`). An emote from the dead, from a player nobody may see
// (a spectator — announcing it would give them away) or inside the
// cooldown after their last one is dropped. The animation is all the
// clients': nothing about the player changes — the facing they asked to
// act it out in is only passed on, wrapped to [-π, π]. Pure over the state.

import type { PlayEmoteRequest } from "@/SocketEvents/PlayEmoteRequest";
import { isEmoteCooldownOver } from "@/Emotes/emote-cooldown";
import { wrapEmoteFacing } from "@/Emotes/emote-facing";
import type { PlayerEmoteState } from "@/Emotes/PlayerEmoteState";
import type { ILorahworldServerGameState } from "../../game-state-schema";
import isPlayerAlive from "../../isPlayerAlive";
import { getPlayerGameModeDefinition } from "../apply-admin-set-game-mode";
import type { TEmoteLogEntry } from "./emote-log";

export interface IPlayEmoteOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  /** Server ticks per second, to measure the cooldown in. */
  tickrate: number;
  log: (entry: TEmoteLogEntry) => void;
}

/** Why an emote was dropped, or null when it played. */
export type TPlayEmoteRefusal = "not_alive" | "unseen" | "cooldown";

/** Act out the emote, or say why not. */
export function resolvePlayEmote(
  opts: IPlayEmoteOpts,
  request: PlayEmoteRequest,
): TPlayEmoteRefusal | null {
  const { state } = opts;
  const uid: string = request.uid;
  if (!isPlayerAlive(state, uid)) {
    return "not_alive";
  }
  if (!getPlayerGameModeDefinition(state, uid).visible) {
    return "unseen";
  }
  const last: PlayerEmoteState | undefined = state.player_emotes?.[uid];
  if (!isEmoteCooldownOver(last?.started_tick ?? null, state.server_tick, opts.tickrate)) {
    return "cooldown";
  }
  state.player_emotes ??= {};
  state.player_emotes[uid] = {
    emote_id: request.emote_id,
    started_tick: state.server_tick,
  };
  opts.log({
    kind: "emotePlayed",
    uid,
    emote_id: request.emote_id,
    facing_yaw: wrapEmoteFacing(request.facing_yaw),
  });
  return null;
}

/** A player left: forget their last emote. */
export function forgetPlayerEmote(state: ILorahworldServerGameState, uid: string): void {
  if (state.player_emotes) {
    delete state.player_emotes[uid];
  }
}

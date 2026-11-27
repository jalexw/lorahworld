// EmoteDefinition.ts
//
// What an emote is, as data: what it is called, how the chat words it, and
// how it plays on the rig. The animation itself is the client's (a keyframe
// clip per emote, see the client's `game/emotes/`).

import type { EmoteId } from "./EmoteId";

/**
 * `once`: the clip plays through and the character goes back to whatever
 * they were doing. `loop`: it keeps playing until the character moves,
 * acts or emotes again (a dance, sitting down).
 */
export type EmotePlayback = "once" | "loop";

export interface EmoteDefinition {
  id: EmoteId;
  /** What the emote menu and the wiki call it. */
  display_name: string;
  /** One line for the wiki and the chat's `/emote` list. */
  description: string;
  /**
   * What onlookers read in the chat after the performer's name, as a
   * sentence: "waves." → "Wren waves."
   */
  chat_action: string;
  /** Other names the chat takes for it (`/emote hello` waves too). */
  aliases: readonly string[];
  playback: EmotePlayback;
  /**
   * Whether only the arms, head and chest take part (a wave): it plays
   * over whatever the legs are doing, so a character can wave on the move.
   * A full-body emote (a bow, a dance) is broken off by moving.
   */
  upper_body: boolean;
}

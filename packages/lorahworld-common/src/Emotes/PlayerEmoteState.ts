// PlayerEmoteState.ts
//
// The last emote a player performed in a world, as the world remembers it:
// which, and on what tick — what the emote cooldown is measured from. In
// the game state as `player_emotes` (optional: a state from before emotes
// simply has none yet). Not persisted; forgotten when the player leaves.

import type { z as zod } from "zod";
import { createEmoteIdSchema } from "./EmoteId";

export function createPlayerEmoteStateSchema(z: typeof zod) {
  return z
    .object({
      emote_id: createEmoteIdSchema(z),
      started_tick: z.number().int().nonnegative(),
    })
    .required({ emote_id: true, started_tick: true })
    .strict();
}

export type PlayerEmoteState = zod.infer<
  ReturnType<typeof createPlayerEmoteStateSchema>
>;

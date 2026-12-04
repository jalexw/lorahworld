import { createCharacterSchema } from "@/player";
import { createPersistedCharacterStateSchema } from "@/player/persisted-character-state";
import { createGameModeIdSchema } from "@/GameModes/GameModeId";
import type { z as zod } from "zod";

/**
 * The `playerJoin` request a client sends over the socket. The client only
 * names the character it wants to play; the server resolves the character
 * (name + appearance) from the database and refuses the join if the character
 * does not belong to the authenticated user.
 */
export function createJoinGameRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("join"),
      uid: z.string().uuid(),
      character_id: z.string().uuid(),
    })
    .required({
      type: true,
      uid: true,
      character_id: true,
    })
    .strict();
}

export type JoinGameRequest = zod.infer<
  ReturnType<typeof createJoinGameRequestSchema>
>;

/**
 * A join request after the server has resolved the requested character. This
 * is what flows into the world worker's game loop; it never crosses the
 * client/server boundary. `persisted_state` is what the character saved on
 * their last leave (inventory, stats, vitals, location), loaded on the main
 * thread; absent or null for a character that has never played.
 */
export function createWorldJoinRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("join"),
      uid: z.string().uuid(),
      character: createCharacterSchema(z),
      persisted_state: createPersistedCharacterStateSchema(z)
        .nullable()
        .optional(),
      // Where the player arrives, when the portal that sent them here says
      // (a dungeon's exit rift: in front of the rift they entered by);
      // overrides the spot they would otherwise resume at or spawn on.
      arrival_position: z
        .tuple([z.number(), z.number(), z.number()])
        .optional(),
      // The player is in god mode (the admin `/god`, which the main thread
      // remembers across worlds): nothing damages them here either.
      god_mode: z.literal(true).optional(),
      // The player's game mode when it is not survival (the admin
      // `/gamemode`, which the main thread remembers across worlds too)
      game_mode: createGameModeIdSchema(z).optional(),
      // The party the player is in (see @/Parties), which the main thread
      // keeps across worlds: their party's auras reach them here, and
      // they cannot wound one another
      party_id: z.string().uuid().optional(),
    })
    .required({
      type: true,
      uid: true,
      character: true,
    })
    .strict();
}

export type WorldJoinRequest = zod.infer<
  ReturnType<typeof createWorldJoinRequestSchema>
>;

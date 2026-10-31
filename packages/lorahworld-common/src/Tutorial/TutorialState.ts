// TutorialState.ts
//
// What the game state of a tutorial world carries (`state.tutorial`, set
// only there — see `createDefaultGameState`'s `tutorial` setting): where
// its rift leads (the server's default world), every player's place in the
// tutorial, which training dummies stand on their posts, and when the ones
// knocked down are stood back up. All of it but the players' progress (which
// leaves with them) is in memory only: a tutorial world booted again posts
// its dummies afresh and raises its rift again.

import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createTutorialProgressSchema } from "./TutorialProgress";

export function createTutorialStateSchema(z: typeof zod) {
  const tick = z.number().int().nonnegative();
  return z
    .object({
      /** Where the rift out of the tutorial leads. */
      exit_world_id: createWorldIdSchema(z),
      /** uid => their place in the tutorial. */
      progress: z.record(z.string().uuid(), createTutorialProgressSchema(z)),
      /** The dummies' spawn ids that have a dummy standing on their post. */
      posted_spawn_ids: z.array(z.number().int().nonnegative()),
      /** Spawn id => the tick a knocked-down dummy is stood back up. */
      respawn_at_ticks: z.record(z.string(), tick),
      /**
       * uid => the tick a player standing in the rift before finishing
       * their training was last told what is left to do (so the reminder
       * is not repeated every tick).
       */
      rift_reminded_at_ticks: z.record(z.string().uuid(), tick),
    })
    .required({
      exit_world_id: true,
      progress: true,
      posted_spawn_ids: true,
      respawn_at_ticks: true,
      rift_reminded_at_ticks: true,
    })
    .strict();
}

export type TutorialState = zod.infer<ReturnType<typeof createTutorialStateSchema>>;

/** A tutorial world's state as it boots, its rift leading to `exit_world_id`. */
export function createTutorialState(exit_world_id: string): TutorialState {
  return {
    exit_world_id,
    progress: {},
    posted_spawn_ids: [],
    respawn_at_ticks: {},
    rift_reminded_at_ticks: {},
  };
}

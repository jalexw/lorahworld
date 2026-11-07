// ServerNpcState.ts
//
// One NPC standing in a world (`state.npcs`, by `npc_id`): which NPC it is,
// where it stands and which way it faces. NPCs keep their place — the
// client turns one to look at a player close by, cosmetically — and are
// nobody's target: no blow, arrow or spell touches them. Announced whole
// to every player arriving in the world (`npcsInWorld`).

import type { z as zod } from "zod";
import { npcTypeIds } from "./NpcTypeId";

/** An NPC's id in its world: short, lower-case, unique there. */
export function createNpcIdSchema(z: typeof zod) {
  return z.string().min(1).max(64).regex(/^[a-z0-9_-]+$/);
}

export function createServerNpcStateSchema(z: typeof zod) {
  return z
    .object({
      npc_id: createNpcIdSchema(z),
      npc_type_id: z.enum(npcTypeIds),
      /** Their feet. */
      position: z.tuple([z.number(), z.number(), z.number()]),
      /** Horizontal facing (forward = (sin(yaw), 0, cos(yaw))). */
      facing_yaw: z.number(),
    })
    .required({ npc_id: true, npc_type_id: true, position: true, facing_yaw: true })
    .strict();
}

export type ServerNpcState = zod.infer<ReturnType<typeof createServerNpcStateSchema>>;

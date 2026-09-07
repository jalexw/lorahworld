import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";

/**
 * A discrete instance of healing landing on a player or mob — a healing
 * orb bursting on them, or a self-heal. Health totals already flow through
 * playerStateUpdated / mobStateUpdated every tick; this event exists so
 * clients can play heal feedback (a glow, a chime) at the moment and place
 * the healing landed. Only healing that actually restored health is
 * announced: an orb bursting on a full-health target sends nothing.
 */
export function createAnnounceEntityHealedEventSchema(z: typeof zod) {
  const entityRefSchema = z.discriminatedUnion("kind", [
    z
      .object({
        kind: z.literal("player"),
        uid: z.string().uuid(),
      })
      .strict(),
    z
      .object({
        kind: z.literal("mob"),
        mob_id: z.string().uuid(),
      })
      .strict(),
  ]);

  return z
    .object({
      type: z.literal("entityHealed"),
      world: createWorldIdSchema(z),
      target: entityRefSchema,
      /** The caster whose spell did the healing (the target itself for a self-heal). */
      source: entityRefSchema,
      /** Health actually restored, never past the target's maximum. */
      amount: z.number().positive(),
      position: z.tuple([z.number(), z.number(), z.number()]),
      server_tick: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      world: true,
      target: true,
      source: true,
      amount: true,
      position: true,
      server_tick: true,
    })
    .strict();
}

export type AnnounceEntityHealedEvent = zod.infer<
  ReturnType<typeof createAnnounceEntityHealedEventSchema>
>;

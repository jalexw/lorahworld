import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createCombatEntityRefSchema } from "@/Combat/CombatEntityRef";

/**
 * A discrete instance of damage dealt to a player or mob. Health totals
 * already flow through playerStateUpdated / mobStateUpdated every tick; this
 * event exists so clients can play hit feedback (damage flashes, numbers) at
 * the moment and place damage lands.
 */
export function createAnnounceEntityDamagedEventSchema(z: typeof zod) {
  const entityRefSchema = createCombatEntityRefSchema(z);

  return z
    .object({
      type: z.literal("entityDamaged"),
      world: createWorldIdSchema(z),
      target: entityRefSchema,
      source: entityRefSchema,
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

export type AnnounceEntityDamagedEvent = zod.infer<
  ReturnType<typeof createAnnounceEntityDamagedEventSchema>
>;

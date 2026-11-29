import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { mobTypeIds } from "@/Combat/MobType";
import { createMobVariantIdSchema } from "@/Combat/mob-variants";
import { statusEffectIds } from "@/StatusEffects/StatusEffectId";
import { MAX_STATUS_EFFECTS_PER_ENTITY } from "@/StatusEffects/StatusEffectInstance";

/**
 * Per-tick snapshot of one mob, broadcast to every player in the world (like
 * playerMoved is for players). Clients upsert mobs from this event — the
 * first snapshot for an unknown mob_id is the spawn — and extrapolate
 * positions from position + velocity between ticks.
 */
export function createAnnounceMobStateEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("mobStateUpdated"),
      world: createWorldIdSchema(z),
      mob_id: z.string().uuid(),
      mob_type_id: z.enum(mobTypeIds),
      /**
       * The variant of its type the mob wears (see `@/Combat/mob-variants`),
       * which the client's model draws; absent for a type without variants.
       * An id the client does not know draws the type's default.
       */
      variant_id: createMobVariantIdSchema(z).optional(),
      position: z.tuple([z.number(), z.number(), z.number()]),
      velocity: z.tuple([z.number(), z.number(), z.number()]),
      health: z.number().nonnegative(),
      max_health: z.number().positive(),
      /** Horizontal facing (forward = (sin(yaw), 0, cos(yaw))). */
      facing_yaw: z.number(),
      /**
       * The status effects spells have laid on it (bound, chilled, burning),
       * for clients to show; absent when none.
       */
      status_effects: z.array(z.enum(statusEffectIds)).max(MAX_STATUS_EFFECTS_PER_ENTITY).optional(),
      /**
       * Set while a woolly animal is shorn (see `@/Combat/mob-fleece`): the
       * client draws it without its fleece. Absent otherwise.
       */
      shorn: z.literal(true).optional(),
      server_tick: z.number().nonnegative().int(),
      server_timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      world: true,
      mob_id: true,
      mob_type_id: true,
      position: true,
      velocity: true,
      health: true,
      max_health: true,
      facing_yaw: true,
      server_tick: true,
      server_timestamp: true,
    })
    .strict();
}

export type AnnounceMobStateEvent = zod.infer<
  ReturnType<typeof createAnnounceMobStateEventSchema>
>;

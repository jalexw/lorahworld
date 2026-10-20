import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { spellIds } from "@/Combat/spells/SpellId";
import { createCombatEntityRefSchema } from "@/Combat/CombatEntityRef";

/**
 * A spell that works without a projectile took effect — a buff or an aura
 * woven, lightning called down, a quake at a caster's feet — broadcast to
 * the world so every client can show it where it happened. Its numbers
 * have already landed (status effects ride on playerStateUpdated /
 * mobStateUpdated, wounds on entityDamaged); this is the spectacle.
 */
export function createAnnounceSpellEffectPlayedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("spellEffectPlayed"),
      world: createWorldIdSchema(z),
      spell_id: z.enum(spellIds),
      caster: createCombatEntityRefSchema(z),
      /** The caster for a buff or an aura, the struck point for an area strike. */
      position: z.tuple([z.number(), z.number(), z.number()]),
      /** Its reach (an aura's or a strike's radius); 0 for the caster alone. */
      radius: z.number().nonnegative(),
      /** Every entity it reached. */
      targets: z.array(createCombatEntityRefSchema(z)),
      /**
       * The points it passed through, for a spell that travels (a chain
       * lightning's bolt through each mob, a blink from start to end).
       */
      path: z.array(z.tuple([z.number(), z.number(), z.number()])).max(16).optional(),
      server_tick: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      world: true,
      spell_id: true,
      caster: true,
      position: true,
      radius: true,
      targets: true,
      server_tick: true,
    })
    .strict();
}

export type AnnounceSpellEffectPlayedEvent = zod.infer<
  ReturnType<typeof createAnnounceSpellEffectPlayedEventSchema>
>;

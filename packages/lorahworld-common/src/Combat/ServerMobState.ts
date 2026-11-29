import { z } from "zod";
import { mobTypeIds } from "./MobType";
import { createCombatEntityRefSchema } from "./CombatEntityRef";
import { createMobVariantIdSchema } from "./mob-variants";
import { statusEffectListSchema } from "@/StatusEffects/StatusEffectInstance";

/**
 * One live mob in the server game state. Max health and other stats are not
 * stored here — they come from the {@link MOB_TYPES} registry by type id.
 */
export const serverMobStateSchema = z
  .object({
    mob_id: z.string().uuid(),
    mob_type_id: z.enum(mobTypeIds),
    /**
     * Which of its type's variants it wears (a rabbit's or a bear's coat;
     * see `mob-variants.ts`), rolled when it spawned. Purely cosmetic;
     * absent for a type without variants.
     */
    variant_id: createMobVariantIdSchema(z).optional(),
    position: z.tuple([z.number(), z.number(), z.number()]),
    velocity: z.tuple([z.number(), z.number(), z.number()]),
    health: z.number().nonnegative(),
    /** Horizontal facing (forward = (sin(yaw), 0, cos(yaw))). */
    facing_yaw: z.number(),
    /** The player this mob is currently aggro'd on, if any. */
    target_uid: z.string().uuid().optional(),
    /**
     * The status effects spells have laid on the mob (bound, chilled,
     * burning — see `@/StatusEffects`), each with the tick it wears off.
     */
    status_effects: statusEffectListSchema.optional(),
    /** Server tick at which this mob may attack again. */
    next_attack_tick: z.number().nonnegative().int().optional(),
    /** Heading used while wandering with no target. */
    wander_yaw: z.number(),
    /** Server tick at which a wandering mob picks a new heading. */
    next_wander_tick: z.number().nonnegative().int(),
    /**
     * Set while a wandering mob stands still for this stretch instead of
     * walking its heading (an animal stopping to graze; see the type's
     * `wander_idle_chance`). Re-rolled with the heading.
     */
    wander_idle: z.literal(true).optional(),
    /**
     * Set while a passive mob (an animal) is running from whatever hurt it:
     * who that was, where they were last seen (it runs from there should
     * they vanish), and the tick the latest hit landed — it calms down
     * `MOB_FLEE_SECONDS` after that.
     */
    fleeing: z
      .object({
        from: createCombatEntityRefSchema(z),
        from_position: z.tuple([z.number(), z.number(), z.number()]),
        since_tick: z.number().nonnegative().int(),
      })
      .strict()
      .optional(),
    /**
     * Server tick since which this mob has continuously been farther than
     * `MOB_DESPAWN_DISTANCE` from every player. Absent while a player is
     * near; once it is `MOB_DESPAWN_AFTER_SECONDS` old the mob despawns.
     */
    far_from_players_since_tick: z.number().nonnegative().int().optional(),
    /**
     * Where a structure's guard was posted. A mob with a home wanders no
     * farther than `STRUCTURE_GUARD_LEASH_RADIUS` from it before heading
     * back; chasing a player is never leashed.
     */
    home_position: z.tuple([z.number(), z.number(), z.number()]).optional(),
    /**
     * The structure site this mob garrisons (see `structure_sites` in the
     * game state): its death counts towards clearing the site.
     */
    structure_site_key: z.string().optional(),
    /**
     * The dungeon roster entry this mob is (see `dungeon` in the game state
     * and `@/Dungeons`): once it is gone, that entry counts as slain.
     */
    dungeon_spawn_id: z.number().int().nonnegative().optional(),
    /**
     * The tutorial's training dummy post this mob stands on (see
     * `tutorial` in the game state and `@/Tutorial`): once it is knocked
     * down, the post is stood a fresh dummy after a moment, and the blow
     * counts towards the training of the player who landed it.
     */
    tutorial_spawn_id: z.number().int().nonnegative().optional(),
    /**
     * For a woolly animal that has been sheared (see `mob-fleece.ts`): the
     * server tick its fleece is grown back by. It is shorn — nothing more
     * to shear, nothing to shed if slain — until then; absent for one never
     * sheared.
     */
    shorn_until_tick: z.number().nonnegative().int().optional(),
  })
  .required({
    mob_id: true,
    mob_type_id: true,
    position: true,
    velocity: true,
    health: true,
    facing_yaw: true,
    wander_yaw: true,
    next_wander_tick: true,
  })
  .strict();

export type ServerMobState = z.infer<typeof serverMobStateSchema>;

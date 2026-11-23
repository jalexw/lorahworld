// ServerSpellZoneState.ts
//
// A lingering spell zone on the ground (Wildfire, Quicksand, Sacred
// Grove): where it lies, how wide, when it next pulses and when it is
// gone, and what each pulse does — the numbers already scaled for the
// caster who laid it, as a projectile's impact is. Kept in the game state
// beside the projectiles (`spell_zones`), stepped by
// `GameState/simulation/spell-zones.ts`; never persisted.

import { z } from "zod";
import { spellIds } from "./spells/SpellId";
import { skillTreeIds } from "@/SkillTrees/SkillTreeId";
import { projectileStatusGrantSchema } from "./ServerProjectileState";

export const serverSpellZoneStateSchema = z
  .object({
    zone_id: z.string().uuid(),
    spell_id: z.enum(spellIds),
    /** Who laid it: credited with its hits, trained by them. */
    owner_uid: z.string().uuid(),
    skill_tree_id: z.enum(skillTreeIds),
    /** The heart of the zone, on the floor. */
    position: z.tuple([z.number(), z.number(), z.number()]),
    radius: z.number().positive(),
    /** Ticks between pulses. */
    pulse_ticks: z.number().int().positive(),
    next_pulse_tick: z.number().int().nonnegative(),
    /** The tick it is gone on (no pulse lands on it). */
    expires_tick: z.number().int().nonnegative(),
    /** Damage to each mob inside per pulse. */
    damage: z.number().nonnegative().optional(),
    /** Debuffs laid on every mob inside per pulse, durations already stretched. */
    effects: z.array(projectileStatusGrantSchema).optional(),
    /** Health restored to each living player inside per pulse. */
    heal: z.number().nonnegative().optional(),
  })
  .strict();

export type ServerSpellZoneState = z.infer<typeof serverSpellZoneStateSchema>;

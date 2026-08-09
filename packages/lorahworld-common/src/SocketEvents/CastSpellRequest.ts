import type { z as zod } from "zod";
import { spellIds } from "@/Combat/Spell";

/**
 * Client → server request to cast a spell. The spell is named by id and its
 * cost and behaviour come from the shared spell registry, so adding a spell
 * needs no new socket event.
 *
 * The server stamps the uid from the authenticated socket, checks mana and
 * the cast cooldown, and resolves the spell along the aim direction described
 * by yaw + pitch (matching the camera's look direction convention; pitch > 0
 * aims up).
 */
export function createCastSpellRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("castSpell"),
      uid: z.string().uuid(),
      spell_id: z.enum(spellIds),
      /** Horizontal aim heading (forward = (sin(yaw), 0, cos(yaw))). */
      yaw: z.number().finite(),
      /** Vertical aim angle in radians; positive aims up. */
      pitch: z
        .number()
        .finite()
        .min(-Math.PI / 2)
        .max(Math.PI / 2),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      spell_id: true,
      yaw: true,
      pitch: true,
      timestamp: true,
    })
    .strict();
}

export type CastSpellRequest = zod.infer<
  ReturnType<typeof createCastSpellRequestSchema>
>;

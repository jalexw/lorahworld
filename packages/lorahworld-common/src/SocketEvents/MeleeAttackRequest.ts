import type { z as zod } from "zod";
import { meleeStrikeIds } from "@/Combat/MeleeStrike";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";

/**
 * Client → server request to swing the held melee weapon. Discrete (one
 * event per swing) rather than a flag on the movement input, because
 * movement inputs are coalesced to the latest one per tick and a flag could
 * be dropped. The server stamps the uid from the authenticated socket before
 * the request reaches the game loop, resolves hits in an arc in front of the
 * attacker, and enforces the swing cooldown.
 *
 * `inventory_slot` names the weapon swung (the held one): its own strike
 * (a sword slashes) is made unless `strike_id` names a technique bound to
 * it that the attacker has learned (see `@/ItemAbilities`); a swing naming
 * a slot that holds no melee weapon, or a strike the weapon cannot make,
 * is ignored. Without a slot the swing is a plain one (`swing`).
 */
export function createMeleeAttackRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("meleeAttack"),
      uid: z.string().uuid(),
      /** Horizontal facing of the swing (forward = (sin(yaw), 0, cos(yaw))). */
      yaw: z.number().finite(),
      /** The inventory slot of the melee weapon swung. */
      inventory_slot: z.number().int().nonnegative().lt(INVENTORY_CAPACITY).optional(),
      /** The strike to make with it (its own strike when omitted). */
      strike_id: z.enum(meleeStrikeIds).optional(),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      yaw: true,
      timestamp: true,
    })
    .strict()
    .refine(
      (request) => request.strike_id === undefined || request.inventory_slot !== undefined,
      "A strike is made with a weapon: name its inventory slot!",
    );
}

export type MeleeAttackRequest = zod.infer<
  ReturnType<typeof createMeleeAttackRequestSchema>
>;

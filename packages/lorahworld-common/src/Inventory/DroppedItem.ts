import type { z as zod } from "zod";
import { createInventoryItemSchema } from "./InventoryItemSchema";

// Tuning for items lying on the ground. The server simulation is the
// authority; the client reads the visual bits (bob height, pickup radius for
// hints) so they live in the common package like the combat constants.

/** Dropped items within this distance of a living player are picked up. */
export const DROPPED_ITEM_PICKUP_RADIUS = 1.4 as const satisfies number;

/**
 * Height above a player's feet the pickup sphere is centred on — roughly the
 * hips, so items at the feet and items on a step up both count.
 */
export const DROPPED_ITEM_PICKUP_CENTER_HEIGHT = 0.8 as const satisfies number;

/** A drop lies around for this long before it vanishes (Minecraft's 5 min). */
export const DROPPED_ITEM_LIFETIME_SECONDS = 300 as const satisfies number;

/**
 * Grace period before a freshly broken block's drop can be collected, so
 * the item is seen popping out of the block before it lands in the pocket.
 */
export const BROKEN_BLOCK_DROP_PICKUP_DELAY_SECONDS = 0.4 as const satisfies number;

/**
 * Grace period before a player can re-collect an item they threw away, so
 * a Q-key drop does not bounce straight back into their inventory.
 */
export const THROWN_ITEM_PICKUP_DELAY_SECONDS = 2 as const satisfies number;

/**
 * Grace period before the stacks a dead player spilled can be collected
 * (by anyone), so they are seen leaving the body first.
 */
export const DEATH_DROP_PICKUP_DELAY_SECONDS = 1 as const satisfies number;

/** Upward speed a dead player's stacks pop out of the body with. */
export const DEATH_DROP_POP_SPEED = 3 as const satisfies number;

/** Sideways scatter speed of a dead player's stacks. */
export const DEATH_DROP_SCATTER_SPEED = 1.5 as const satisfies number;

/**
 * Height above a dead player's feet their stacks spill out from (scaled by
 * the character's height): roughly the hips of the fallen body.
 */
export const DEATH_DROP_RELEASE_HEIGHT = 0.9 as const satisfies number;

/** Gravity applied to falling drops (matches player gravity). */
export const DROPPED_ITEM_GRAVITY = -25 as const satisfies number;

/** Upward speed a drop pops out of a broken block with. */
export const BROKEN_BLOCK_DROP_POP_SPEED = 3.5 as const satisfies number;

/** Sideways scatter speed of a drop popping out of a broken block. */
export const BROKEN_BLOCK_DROP_SCATTER_SPEED = 1.2 as const satisfies number;

/** Forward and upward speed of an item a player throws away. */
export const THROWN_ITEM_FORWARD_SPEED = 5 as const satisfies number;
export const THROWN_ITEM_UPWARD_SPEED = 2.5 as const satisfies number;

/** Height above a player's feet that a thrown item leaves from. */
export const THROWN_ITEM_RELEASE_HEIGHT = 1.4 as const satisfies number;

/**
 * Speed below which a drop is considered at rest once it touches the
 * ground; resting drops stop moving (and stop being re-broadcast).
 */
export const DROPPED_ITEM_REST_SPEED = 0.05 as const satisfies number;

/** Fraction of horizontal speed kept per second while sliding on the ground. */
export const DROPPED_ITEM_GROUND_FRICTION_PER_SECOND = 0.02 as const satisfies number;

/**
 * One item stack lying (or flying) in the world. Dropped items fall under
 * gravity until they land on the ground sampler (terrain + solid blocks),
 * then rest; the server broadcasts a snapshot whenever one moves, and
 * clients dead-reckon between snapshots like they do for mobs.
 */
export function createServerDroppedItemStateSchema(z: typeof zod) {
  return z
    .object({
      dropped_item_id: z.string().uuid(),
      item: createInventoryItemSchema(z),
      position: z.tuple([z.number(), z.number(), z.number()]),
      velocity: z.tuple([z.number(), z.number(), z.number()]),
      /** True once the drop has landed and stopped moving. */
      resting: z.boolean(),
      dropped_at_tick: z.number().nonnegative().int(),
      /** Server tick from which players may pick this drop up. */
      pickup_ready_tick: z.number().nonnegative().int(),
      /** The drop vanishes at this server tick if nobody collects it. */
      expires_at_tick: z.number().nonnegative().int(),
      /** The player who threw it away, when a player did. */
      dropped_by_uid: z.string().uuid().optional(),
    })
    .required({
      dropped_item_id: true,
      item: true,
      position: true,
      velocity: true,
      resting: true,
      dropped_at_tick: true,
      pickup_ready_tick: true,
      expires_at_tick: true,
    })
    .strict();
}

export type ServerDroppedItemState = zod.infer<
  ReturnType<typeof createServerDroppedItemStateSchema>
>;

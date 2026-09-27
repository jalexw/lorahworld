import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createEquipmentStateSchema } from "@/Equipment/EquipmentState";

/**
 * A snapshot of what one player wears, broadcast to the whole world whenever
 * it changes (everyone sees everyone's clothes): on their join (their
 * persisted gear, or the starter outfit granted on a first join), and after
 * every equip / unequip. A player who joins is also sent one per player
 * already in the world, to their own room, so they can dress the characters
 * already there. Clients mirror it as-is — equipment is server-authoritative.
 */
export function createAnnouncePlayerEquipmentUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerEquipmentUpdated"),
      world: createWorldIdSchema(z),
      uid: z.string().uuid(),
      equipment: createEquipmentStateSchema(z),
      server_tick: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      world: true,
      uid: true,
      equipment: true,
      server_tick: true,
    })
    .strict();
}

export type AnnouncePlayerEquipmentUpdatedEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerEquipmentUpdatedEventSchema>
>;

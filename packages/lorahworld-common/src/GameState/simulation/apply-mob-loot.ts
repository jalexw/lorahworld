// apply-mob-loot.ts
//
// What a slain mob leaves behind: its type's loot table (see
// `MobTypeDefinition.loot`) rolled once, each stack popping out of the body
// and scattering like a dead player's pockets. Runs the moment the killing
// blow lands — the damage helpers fire `onMobKilled` however it died (a
// swing, a spell, an arrow) — so the stacks leave from where it fell.
// Despawned mobs (a peaceful or no-mobs switch, the distance cull) drop nothing.

import type { ServerMobState } from "@/Combat/ServerMobState";
import { getMobTypeDefinition } from "@/Combat/MobType";
import {
  rollItemDrops,
  type IRolledItemDrop,
  type TDropRoll,
} from "@/Inventory/item-drops";
import {
  DEATH_DROP_POP_SPEED,
  DEATH_DROP_SCATTER_SPEED,
} from "@/Inventory/DroppedItem";
import {
  spawnDroppedItem,
  type IDroppedItemSimulationOpts,
} from "./dropped-items";

export interface IApplyMobLootOpts extends IDroppedItemSimulationOpts {
  /** Randomness for the table and the scatter; injectable so tests are exact. */
  roll?: TDropRoll;
}

/**
 * Drop a slain mob's loot where it fell. Returns the ids of the drops
 * spawned (none for a mob without loot, or when every roll missed).
 */
export function dropMobLoot(
  opts: IApplyMobLootOpts,
  mob: Pick<ServerMobState, "mob_type_id" | "position">,
): string[] {
  const roll: TDropRoll = opts.roll ?? Math.random;
  const definition = getMobTypeDefinition(mob.mob_type_id);
  if (!definition.loot || definition.loot.length === 0) {
    return [];
  }
  const drops: IRolledItemDrop[] = rollItemDrops(definition.loot, roll);
  const [mx, my, mz] = mob.position;
  const releaseY: number = my + definition.hitbox_center_height;
  const dropped_item_ids: string[] = [];
  for (const drop of drops) {
    const scatterAngle: number = roll() * Math.PI * 2;
    const dropped = spawnDroppedItem(opts, {
      item_type_id: drop.item_type_id,
      quantity: drop.quantity,
      position: [mx, releaseY, mz],
      velocity: [
        Math.cos(scatterAngle) * DEATH_DROP_SCATTER_SPEED,
        DEATH_DROP_POP_SPEED,
        Math.sin(scatterAngle) * DEATH_DROP_SCATTER_SPEED,
      ],
      origin: "loot",
    });
    dropped_item_ids.push(dropped.dropped_item_id);
  }
  return dropped_item_ids;
}

export default dropMobLoot;

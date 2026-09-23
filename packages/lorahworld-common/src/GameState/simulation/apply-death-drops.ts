// apply-death-drops.ts
//
// What a killed player's pockets do, per their world's inventory-on-death
// rule: nothing (`keep_all`), everything spills out of the body
// (`drop_all`), or the resources spill while the gear stays
// (`keep_equipment`). Runs the moment the killing blow lands — the damage
// helpers fire `onPlayerKilled` (combat-simulation-opts.ts) however the
// player died: a swing, a spell, a mob, a projectile, /suicide — so the
// body is still where it fell and no respawn can have touched the player
// yet. The stacks pop out of the body and scatter like a broken block's
// drops; the dead player collects them like anyone else once they are back
// on their feet and standing over them, if nobody beat them to it.

import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import type { TDropRoll } from "@/Inventory/block-drops";
import { selectInventorySlotsDroppedOnDeath } from "@/Inventory/death-drops";
import {
  DEATH_DROP_POP_SPEED,
  DEATH_DROP_RELEASE_HEIGHT,
  DEATH_DROP_SCATTER_SPEED,
} from "@/Inventory/DroppedItem";
import { getCharacterHeightScale } from "@/player/character-height";
import {
  spawnDroppedItem,
  type IDroppedItemSimulationOpts,
} from "./dropped-items";

export interface IApplyDeathDropsOpts extends IDroppedItemSimulationOpts {
  /** Randomness for the scatter direction; injectable so tests are exact. */
  roll?: TDropRoll;
}

export interface IDeathDrops {
  uid: string;
  /** The drops that came out of this player's pockets, in slot order. */
  dropped_item_ids: readonly string[];
}

/**
 * Spill what the world's rule says out of a player who has just been
 * killed. Each occupied slot chosen becomes one drop of the whole stack,
 * popping out of the body and scattering; the slots are emptied and the
 * owner is sent their new inventory. Returns null — and touches nothing —
 * when the player has nothing to drop (or the rule drops nothing), so
 * `keep_all` costs nothing.
 */
export function dropInventoryOnDeath(
  opts: IApplyDeathDropsOpts,
  uid: string,
): IDeathDrops | null {
  const { state } = opts;
  const roll: TDropRoll = opts.roll ?? Math.random;
  const inventory = state.player_inventories[uid];
  const movement = state.player_positions[uid];
  if (!inventory || !movement) {
    return null;
  }
  const droppedSlots: readonly number[] = selectInventorySlotsDroppedOnDeath(
    inventory.slots,
    state.inventory_on_death,
  );
  if (droppedSlots.length === 0) {
    return null;
  }
  const heightScale: number = getCharacterHeightScale(
    state.player_appearances[uid],
  );
  const [px, py, pz] = movement.position;
  const slots: (IInventoryItem | null)[] = [...inventory.slots];
  const dropped_item_ids: string[] = [];
  for (const index of droppedSlots) {
    const stack: IInventoryItem | null = slots[index] ?? null;
    if (!stack) {
      continue;
    }
    slots[index] = null;
    const scatterAngle: number = roll() * Math.PI * 2;
    const drop = spawnDroppedItem(opts, {
      item_type_id: stack.item_type_id,
      quantity: stack.quantity,
      position: [px, py + DEATH_DROP_RELEASE_HEIGHT * heightScale, pz],
      velocity: [
        Math.cos(scatterAngle) * DEATH_DROP_SCATTER_SPEED,
        DEATH_DROP_POP_SPEED,
        Math.sin(scatterAngle) * DEATH_DROP_SCATTER_SPEED,
      ],
      origin: "death",
      dropped_by_uid: uid,
    });
    dropped_item_ids.push(drop.dropped_item_id);
  }
  inventory.slots = slots;
  opts.log({ kind: "inventoryUpdated", uid });
  return { uid, dropped_item_ids };
}

export default dropInventoryOnDeath;

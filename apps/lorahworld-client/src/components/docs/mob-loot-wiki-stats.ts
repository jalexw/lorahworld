// mob-loot-wiki-stats.ts
//
// What the wiki says about mob loot (`MobTypeDefinition.loot`): what a mob
// drops when slain, on its mob entry, and which mobs drop an item, on the
// item's entry.

import {
  listMobTypeDefinitions,
  type MobTypeDefinition,
} from "@lorahworld/common/Combat";
import {
  getItemTypeDefinition,
  itemDropQuantityRange,
  type IItemDropEntry,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import type { WikiStat } from "./wiki-stat-list";

/** "Arrow (2–5, 75% chance)", "Longbow (2% chance)", "Stick". */
export function describeItemDrop(name: string, entry: IItemDropEntry): string {
  const [min, max] = itemDropQuantityRange(entry);
  const parts: string[] = [];
  if (max > min) {
    parts.push(`${min}–${max}`);
  } else if (min > 1) {
    parts.push(`×${min}`);
  }
  if (entry.chance < 1) {
    parts.push(`${Math.round(entry.chance * 100)}% chance`);
  }
  return parts.length > 0 ? `${name} (${parts.join(", ")})` : name;
}

/** A mob's "Drops" row, or null for a mob that drops nothing. */
export function describeMobLoot(definition: MobTypeDefinition): WikiStat | null {
  const loot = definition.loot ?? [];
  if (loot.length === 0) {
    return null;
  }
  return {
    label: "Drops",
    value: loot
      .map((entry) =>
        describeItemDrop(getItemTypeDefinition(entry.item_type_id).display_name, entry),
      )
      .join(", "),
    hint: "Rolled when it is slain (not when it despawns); walk over a drop to pick it up",
  };
}

/** The mobs whose loot can leave this item on the ground. */
export function listMobsDroppingItem(
  item_type_id: ItemTypeId,
): { mob: MobTypeDefinition; entry: IItemDropEntry }[] {
  return listMobTypeDefinitions().flatMap((mob) =>
    (mob.loot ?? [])
      .filter((entry) => entry.item_type_id === item_type_id)
      .map((entry) => ({ mob, entry })),
  );
}

/** An item's "Carried by" row, or null when no mob drops it. */
export function describeItemMobSources(item_type_id: ItemTypeId): WikiStat | null {
  const sources = listMobsDroppingItem(item_type_id);
  if (sources.length === 0) {
    return null;
  }
  return {
    label: "Carried by",
    value: sources
      .map(({ mob, entry }) => describeItemDrop(mob.display_name, entry))
      .join(", "),
    hint: "Slay the mob and it may drop this",
  };
}

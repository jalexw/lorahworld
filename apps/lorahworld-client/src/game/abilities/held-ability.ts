// held-ability.ts
//
// The ability the held weapon will use on left click: its options (its own
// ability, then the bound ones; see `@lorahworld/common/ItemAbilities`) and
// the one selected for it, falling back to its own ability when the
// selection is gone or not learned. Pure, so the combat controls, the
// ability bar and the R key agree.

import type { IInventoryItem } from "@lorahworld/common/Inventory";
import {
  cycleItemAbilityIndex,
  listItemAbilityOptions,
  resolveItemAbilityIndex,
  type TItemAbilityOption,
} from "@lorahworld/common/ItemAbilities";
import type { PlayerSkills } from "@lorahworld/common/SkillTrees";

export interface IHeldAbilities {
  item: IInventoryItem;
  options: TItemAbilityOption[];
  /** The option in use (-1 when the weapon has none). */
  index: number;
  option: TItemAbilityOption | null;
}

/** The held item's abilities, or null when it has none (a block, a bow). */
export function resolveHeldAbilities(
  item: IInventoryItem | null,
  skills: PlayerSkills,
  selected: Readonly<Record<string, number>>,
): IHeldAbilities | null {
  if (!item) {
    return null;
  }
  const options: TItemAbilityOption[] = listItemAbilityOptions(item, skills);
  if (options.length === 0) {
    return null;
  }
  const index: number = resolveItemAbilityIndex(options, selected[item.item_id]);
  return { item, options, index, option: options[index] ?? null };
}

/** The index R (or Shift+R) switches the held weapon to, or null for nothing to switch. */
export function nextHeldAbilityIndex(
  held: IHeldAbilities | null,
  direction: 1 | -1,
): number | null {
  if (!held) {
    return null;
  }
  const next: number = cycleItemAbilityIndex(held.options, held.index, direction);
  return next >= 0 && next !== held.index ? next : null;
}

// item-ability-selection.ts
//
// Which of a weapon's abilities is in hand. The selection is the client's
// (the ability bar, R to cycle); the server only checks that whatever the
// player uses is the weapon's own or a learned, bound one. These keep the
// selection pointing at something usable when the options change under it
// (an ability unbound, a tree reset, a weapon changing hands).

import type { TItemAbilityOption } from "./item-ability-options";

/**
 * The option index actually in use for a remembered selection: the
 * selection itself when it is still there and learned, otherwise the
 * weapon's own ability (the first usable option). -1 when nothing is
 * usable.
 */
export function resolveItemAbilityIndex(
  options: readonly TItemAbilityOption[],
  selected: number | undefined,
): number {
  if (
    selected !== undefined &&
    selected >= 0 &&
    selected < options.length &&
    options[selected]!.learned
  ) {
    return selected;
  }
  return options.findIndex((option) => option.learned);
}

/**
 * The next usable option after the current one (`direction` 1) or before
 * it (-1), wrapping around and skipping abilities the holder has not
 * learned. Stays put when there is nothing else to switch to.
 */
export function cycleItemAbilityIndex(
  options: readonly TItemAbilityOption[],
  selected: number | undefined,
  direction: 1 | -1 = 1,
): number {
  const current: number = resolveItemAbilityIndex(options, selected);
  if (current < 0) {
    return -1;
  }
  for (let step = 1; step < options.length; step++) {
    const index: number =
      (((current + direction * step) % options.length) + options.length) %
      options.length;
    if (options[index]!.learned) {
      return index;
    }
  }
  return current;
}

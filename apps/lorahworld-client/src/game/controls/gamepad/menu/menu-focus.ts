"use client";

// menu-focus.ts
//
// Working a menu with the pad: the things it does in the menu layer
// (`menu-layer.ts`) — move the focus the way the D-pad points
// (`spatial-navigation.ts`), press what is in focus, back out of the
// innermost layer, turn the tabs, scroll. The UI library's controls
// (Radix) are worked the way a keyboard works them: a slider takes ←/→, a
// select opens and picks on Enter, and Esc closes whatever is innermost —
// so the pad sends those keys to them, and a plain button is clicked.

import {
  pickFirstInReadingOrder,
  pickSpatialNeighbor,
  type MenuDirection,
} from "./spatial-navigation";
import {
  activeElementIn,
  candidates,
  findMenuLayer,
  focusForPad,
  isMenuTarget,
  menuTargets,
  sendMenuKey,
} from "./menu-layer";

/** The dialogs' close "X" (GameDialogContent): last pick for a first focus. */
const DIALOG_CLOSE_SELECTOR = "[data-game-dialog-close]" as const satisfies string;

const ARROW_KEYS: Readonly<Record<MenuDirection, string>> = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
};

/** The control a menu's first move lands on: the first in reading order, its close "X" last. */
function focusFirst(layer: HTMLElement): void {
  const targets: HTMLElement[] = menuTargets(layer);
  const content: HTMLElement[] = targets.filter((target) => !target.matches(DIALOG_CLOSE_SELECTOR));
  const first: HTMLElement | null = pickFirstInReadingOrder(candidates(content.length > 0 ? content : targets));
  if (first) {
    focusForPad(first);
  }
}

/** The D-pad (or the left stick) pointed `direction`. */
export function moveMenuFocus(direction: MenuDirection): void {
  const layer: HTMLElement | null = findMenuLayer();
  if (!layer) {
    return;
  }
  const active: HTMLElement | null = activeElementIn(layer);
  // A select's open list moves itself, up and down
  if (layer.getAttribute("role") === "listbox") {
    if (direction === "up" || direction === "down") {
      sendMenuKey(active ?? layer, ARROW_KEYS[direction]);
    }
    return;
  }
  // A slider takes ← and → as its own
  if (active?.getAttribute("role") === "slider" && (direction === "left" || direction === "right")) {
    sendMenuKey(active, ARROW_KEYS[direction]);
    return;
  }
  const targets: HTMLElement[] = menuTargets(layer);
  if (!active || !targets.includes(active)) {
    focusFirst(layer);
    return;
  }
  const next: HTMLElement | null = pickSpatialNeighbor(
    active.getBoundingClientRect(),
    candidates(targets.filter((target) => target !== active)),
    direction,
  );
  if (next) {
    focusForPad(next);
  }
}

/** The confirm button: press what is in focus (with nothing in focus, focus the first control). */
export function activateMenuFocus(): void {
  const layer: HTMLElement | null = findMenuLayer();
  if (!layer) {
    return;
  }
  const active: HTMLElement | null = activeElementIn(layer);
  if (!active || !isMenuTarget(active)) {
    focusFirst(layer);
    return;
  }
  const role: string | null = active.getAttribute("role");
  if (role === "combobox" || role === "option") {
    sendMenuKey(active, "Enter"); // a select opens, an option is picked, on Enter
    return;
  }
  if (role === "slider") {
    return;
  }
  active.click();
}

/** The back button: Esc, which the innermost layer (a select's list, then the dialog) closes on. */
export function backOutOfMenu(): void {
  if (typeof document === "undefined") {
    return;
  }
  sendMenuKey(document.activeElement ?? document.body, "Escape");
}

/** The bumpers: the menu's next (1) or previous (-1) tab, chosen and focused. */
export function switchMenuTab(direction: 1 | -1): void {
  const layer: HTMLElement | null = findMenuLayer();
  const tablist: HTMLElement | null = layer?.querySelector<HTMLElement>('[role="tablist"]') ?? null;
  if (!tablist) {
    return;
  }
  const tabs: HTMLElement[] = Array.from(tablist.querySelectorAll<HTMLElement>('[role="tab"]')).filter(
    isMenuTarget,
  );
  if (tabs.length === 0) {
    return;
  }
  const current: number = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
  const next: HTMLElement | undefined =
    current < 0 ? tabs[0] : tabs[(((current + direction) % tabs.length) + tabs.length) % tabs.length];
  if (next) {
    next.click();
    focusForPad(next);
  }
}

function isScrollable(element: HTMLElement): boolean {
  const overflow: string = getComputedStyle(element).overflowY;
  return (overflow === "auto" || overflow === "scroll") && element.scrollHeight > element.clientHeight;
}

/** The right stick: scroll the menu — the scrolling box round what is in focus, else the layer's. */
export function scrollMenu(pixels: number): void {
  const layer: HTMLElement | null = findMenuLayer();
  if (!layer) {
    return;
  }
  let box: HTMLElement | null = activeElementIn(layer);
  while (box && box !== layer && !isScrollable(box)) {
    box = box.parentElement;
  }
  const scroller: HTMLElement | undefined =
    box && isScrollable(box)
      ? box
      : [layer, ...Array.from(layer.querySelectorAll<HTMLElement>("*"))].find(isScrollable);
  scroller?.scrollBy({ top: pixels });
}

"use client";

// menu-focus.ts
//
// Working a menu with the pad: the things it does in the menu layer
// (`menu-layer.ts`) — move the focus the way the D-pad points
// (`spatial-navigation.ts`), press what is in focus, back out of the
// innermost layer, turn the tabs, scroll. The UI library's controls
// (Radix) are worked the way a keyboard works them: a slider takes ←/→, a
// select or a dropdown menu opens on Enter and a select picks on it, a
// roving tab row chooses on focus or Enter, and Esc closes whatever is
// innermost — so the pad sends those keys to them, and a plain button is
// clicked. On the pages outside the game a text field is handed to the
// on-screen keyboard (`IMenuScope.typeInto`).

import {
  pickFirstInReadingOrder,
  pickSpatialNeighbor,
  type MenuDirection,
} from "./spatial-navigation";
import {
  IN_GAME_MENU_SCOPE,
  activeElementIn,
  candidates,
  findMenuLayer,
  focusForPad,
  isMenuTarget,
  isShownControl,
  isTypingField,
  menuTargets,
  sendMenuKey,
  type IMenuScope,
} from "./menu-layer";

/** A scope that can also type: where a confirmed text field goes. */
export interface IMenuActionScope extends IMenuScope {
  typeInto?: (field: HTMLInputElement | HTMLTextAreaElement) => void;
}

/** The dialogs' close "X" (GameDialogContent): last pick for a first focus. */
const DIALOG_CLOSE_SELECTOR = "[data-game-dialog-close]" as const satisfies string;

const ARROW_KEYS: Readonly<Record<MenuDirection, string>> = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
};

/** The control a menu's first move lands on: the first in reading order, its close "X" last. */
function focusFirst(layer: HTMLElement, scope: IMenuScope): void {
  const targets: HTMLElement[] = menuTargets(layer, scope);
  const content: HTMLElement[] = targets.filter((target) => !target.matches(DIALOG_CLOSE_SELECTOR));
  const first: HTMLElement | null = pickFirstInReadingOrder(candidates(content.length > 0 ? content : targets));
  if (first) {
    focusForPad(first);
  }
}

/** The D-pad (or the left stick) pointed `direction`. */
export function moveMenuFocus(direction: MenuDirection, scope: IMenuScope = IN_GAME_MENU_SCOPE): void {
  const layer: HTMLElement | null = findMenuLayer(scope);
  if (!layer) {
    return;
  }
  const active: HTMLElement | null = activeElementIn(layer);
  // A select's open list, or a dropdown menu, moves itself up and down
  const role: string | null = layer.getAttribute("role");
  if (role === "listbox" || role === "menu") {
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
  const targets: HTMLElement[] = menuTargets(layer, scope);
  if (!active || !targets.includes(active)) {
    focusFirst(layer, scope);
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
export function activateMenuFocus(scope: IMenuActionScope = IN_GAME_MENU_SCOPE): void {
  const layer: HTMLElement | null = findMenuLayer(scope);
  if (!layer) {
    return;
  }
  const active: HTMLElement | null = activeElementIn(layer);
  if (!active || !isMenuTarget(active, scope)) {
    focusFirst(layer, scope);
    return;
  }
  if (isTypingField(active)) {
    scope.typeInto?.(active);
    return;
  }
  const role: string | null = active.getAttribute("role");
  if (role === "combobox" || role === "option" || active.getAttribute("aria-haspopup") === "menu") {
    // A select or a dropdown menu opens, an option is picked, on Enter
    sendMenuKey(active, "Enter");
    return;
  }
  if (role === "slider") {
    return;
  }
  active.click();
  // A roving tab chooses on focus or Enter, not a click
  if (role === "tab" && active.getAttribute("aria-selected") !== "true") {
    sendMenuKey(active, "Enter");
  }
}

/** The back button: Esc, which the innermost layer (a select's list, then the dialog) closes on. */
export function backOutOfMenu(): void {
  if (typeof document === "undefined") {
    return;
  }
  sendMenuKey(document.activeElement ?? document.body, "Escape");
}

/** The bumpers: the menu's next (1) or previous (-1) tab, chosen and focused. */
export function switchMenuTab(direction: 1 | -1, scope: IMenuScope = IN_GAME_MENU_SCOPE): void {
  const layer: HTMLElement | null = findMenuLayer(scope);
  const tablist: HTMLElement | null = layer?.querySelector<HTMLElement>('[role="tablist"]') ?? null;
  if (!tablist) {
    return;
  }
  // Every tab, those a roving row keeps out of the tab order too
  const tabs: HTMLElement[] = Array.from(tablist.querySelectorAll<HTMLElement>('[role="tab"]')).filter(
    isShownControl,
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
    if (next.getAttribute("aria-selected") !== "true") {
      sendMenuKey(next, "Enter");
    }
  }
}

function isScrollable(element: HTMLElement): boolean {
  const overflow: string = getComputedStyle(element).overflowY;
  return (overflow === "auto" || overflow === "scroll") && element.scrollHeight > element.clientHeight;
}

/**
 * The right stick: scroll the menu — the scrolling box round what is in
 * focus, else the layer's, else (on a page) the page.
 */
export function scrollMenu(pixels: number, scope: IMenuScope = IN_GAME_MENU_SCOPE): void {
  const layer: HTMLElement | null = findMenuLayer(scope);
  if (!layer) {
    return;
  }
  let box: HTMLElement | null = activeElementIn(layer);
  while (box && box !== layer && !isScrollable(box)) {
    box = box.parentElement;
  }
  const scroller: Element | null | undefined =
    box && isScrollable(box)
      ? box
      : layer === document.body
        ? document.scrollingElement
        : [layer, ...Array.from(layer.querySelectorAll<HTMLElement>("*"))].find(isScrollable);
  scroller?.scrollBy({ top: pixels });
}

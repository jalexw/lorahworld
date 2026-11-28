"use client";

// menu-layer.ts
//
// The part of the page a gamepad works: the layer — an open select's list
// or dropdown menu the focus is in, else the topmost open dialog, else (on
// the pages outside the game) the page itself — the controls in it the
// D-pad's moves may land on (enabled, shown, in the tab order or a
// roving-focus item, not a native picker the pad cannot work, the
// innermost of nested ones), focusing one for the pad, and sending a key
// the way a keyboard's press reaches the page's handlers.

import type { ISpatialCandidate } from "./spatial-navigation";

/** How the pad works the page it is on. */
export interface IMenuScope {
  /**
   * The pages outside the game: with no dialog open the page itself is
   * the layer, and text fields are controls (typed into on the on-screen
   * keyboard). In the game a menu is always a dialog, and has none.
   */
  page: boolean;
}

export const IN_GAME_MENU_SCOPE: IMenuScope = Object.freeze({ page: false });
export const PAGE_MENU_SCOPE: IMenuScope = Object.freeze({ page: true });

const FOCUSABLE_SELECTOR: string = [
  "button",
  "a[href]",
  "input",
  "select",
  "textarea",
  "[tabindex]",
  '[role="slider"]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[role="combobox"]',
  '[role="tab"]',
  '[role="radio"]',
  '[role="option"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
].join(", ");

/**
 * Roles a component moves the focus among itself, keeping all but one out
 * of the tab order (tabindex -1): a select's options, a radio group, a
 * menu's items. The pad may land on any of them. Not a roving tab row's
 * other tabs: a tab chooses itself as it takes the focus, so a D-pad move
 * passing over the row would switch the page under the player — the
 * bumpers turn tabs instead (`switchMenuTab`).
 */
const ROVING_ROLES: ReadonlySet<string> = new Set([
  "option",
  "radio",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
]);

/** Inputs typed into: on the pages, the on-screen keyboard's; never in the game's menus. */
const TEXT_INPUT_TYPES: ReadonlySet<string> = new Set([
  "text",
  "search",
  "email",
  "number",
  "password",
  "url",
  "tel",
]);

/** Inputs whose own picker (the system's colour or file dialog) a pad cannot work. */
const NATIVE_PICKER_TYPES: ReadonlySet<string> = new Set(["color", "file", "date", "time", "datetime-local", "month", "week"]);

/** Popups the focus is worked inside of while it is in one. */
const POPUP_SELECTOR = '[role="listbox"], [role="menu"]' as const satisfies string;

const OPEN_DIALOG_SELECTOR =
  '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]' as const satisfies string;

/** A field typed into: a text input or a text area. */
export function isTypingField(element: Element): element is HTMLInputElement | HTMLTextAreaElement {
  if (element instanceof HTMLTextAreaElement) {
    return true;
  }
  return element instanceof HTMLInputElement && TEXT_INPUT_TYPES.has(element.type);
}

/** Whether `element` is a control shown and working: enabled, with a box, not hidden. */
export function isShownControl(element: HTMLElement): boolean {
  if (element.matches(":disabled") || element.getAttribute("aria-disabled") === "true") {
    return false;
  }
  const rect: DOMRect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== "hidden";
}

/** Whether the pad's moves may land on `element`. */
export function isMenuTarget(element: HTMLElement, scope: IMenuScope = IN_GAME_MENU_SCOPE): boolean {
  if (!isShownControl(element)) {
    return false;
  }
  const role: string | null = element.getAttribute("role");
  if (element.tabIndex < 0 && !(role && ROVING_ROLES.has(role))) {
    return false; // taken out of the tab order: not a control
  }
  if (element instanceof HTMLInputElement && NATIVE_PICKER_TYPES.has(element.type)) {
    return false;
  }
  return !((isTypingField(element) && !scope.page) || element.isContentEditable || element.closest("[data-gamepad-skip]"));
}

export function activeElementIn(layer: HTMLElement): HTMLElement | null {
  const active: Element | null = document.activeElement;
  return active instanceof HTMLElement && layer.contains(active) && active !== layer ? active : null;
}

/**
 * The layer the pad works: an open select's list or dropdown menu the
 * focus is in, else the topmost open dialog (the one the focus is in, or
 * the last opened), else — on a page — the page; null in the game with no
 * menu open.
 */
export function findMenuLayer(scope: IMenuScope = IN_GAME_MENU_SCOPE): HTMLElement | null {
  if (typeof document === "undefined") {
    return null;
  }
  const active: Element | null = document.activeElement;
  const popup: HTMLElement | null = active?.closest<HTMLElement>(POPUP_SELECTOR) ?? null;
  if (popup) {
    return popup;
  }
  const dialogs: HTMLElement[] = Array.from(document.querySelectorAll<HTMLElement>(OPEN_DIALOG_SELECTOR));
  const dialog: HTMLElement | null =
    dialogs.find((candidate) => active && candidate.contains(active)) ?? dialogs[dialogs.length - 1] ?? null;
  return dialog ?? (scope.page ? document.body : null);
}

/** The controls in `layer`, the innermost of nested ones (a button inside a link is one control). */
export function menuTargets(layer: HTMLElement, scope: IMenuScope = IN_GAME_MENU_SCOPE): HTMLElement[] {
  const targets: HTMLElement[] = Array.from(layer.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => isMenuTarget(element, scope),
  );
  return targets.filter((target) => !targets.some((other) => other !== target && target.contains(other)));
}

export function candidates(elements: readonly HTMLElement[]): ISpatialCandidate<HTMLElement>[] {
  return elements.map((item) => ({ item, rect: item.getBoundingClientRect() }));
}

/** Focus `element` for the pad, scrolled into view. */
export function focusForPad(element: HTMLElement): void {
  element.focus({ preventScroll: true });
  element.scrollIntoView({ block: "nearest", inline: "nearest" });
}

/** Send `key` down and up at `target`, the way a keyboard's press reaches the page's handlers. */
export function sendMenuKey(target: EventTarget, key: string): void {
  const init: KeyboardEventInit = { key, code: key, bubbles: true, cancelable: true, composed: true };
  target.dispatchEvent(new KeyboardEvent("keydown", init));
  target.dispatchEvent(new KeyboardEvent("keyup", init));
}

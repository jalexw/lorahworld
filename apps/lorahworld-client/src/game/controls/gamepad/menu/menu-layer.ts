"use client";

// menu-layer.ts
//
// The part of the page a gamepad works in a menu: the layer — an open
// select's list it is in, else the topmost open dialog — the controls in
// it the D-pad's moves may land on (enabled, shown, in the tab order, not
// a field to type into), focusing one for the pad, and sending a key the
// way a keyboard's press reaches the page's handlers.

import type { ISpatialCandidate } from "./spatial-navigation";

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
  '[role="option"]',
].join(", ");

/** Inputs the pad cannot type into: left out of the moves. */
const TEXT_INPUT_TYPES: ReadonlySet<string> = new Set([
  "text",
  "search",
  "email",
  "number",
  "password",
  "url",
  "tel",
]);

function isTypingField(element: HTMLElement): boolean {
  if (element instanceof HTMLTextAreaElement || element.isContentEditable) {
    return true;
  }
  return element instanceof HTMLInputElement && TEXT_INPUT_TYPES.has(element.type);
}

/** Whether the pad's moves may land on `element`. */
export function isMenuTarget(element: HTMLElement): boolean {
  if (element.matches(":disabled") || element.getAttribute("aria-disabled") === "true") {
    return false;
  }
  // Radix focuses a select's options itself (tabindex -1); anything else
  // taken out of the tab order is not a control
  if (element.tabIndex < 0 && element.getAttribute("role") !== "option") {
    return false;
  }
  if (isTypingField(element) || element.closest("[data-gamepad-skip]")) {
    return false;
  }
  const rect: DOMRect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== "hidden";
}

export function activeElementIn(layer: HTMLElement): HTMLElement | null {
  const active: Element | null = document.activeElement;
  return active instanceof HTMLElement && layer.contains(active) && active !== layer ? active : null;
}

/** The layer the pad works: an open select's list it is in, else the topmost open dialog. */
export function findMenuLayer(): HTMLElement | null {
  if (typeof document === "undefined") {
    return null;
  }
  const active: Element | null = document.activeElement;
  const listbox: HTMLElement | null = active?.closest<HTMLElement>('[role="listbox"]') ?? null;
  if (listbox) {
    return listbox;
  }
  const dialogs: HTMLElement[] = Array.from(
    document.querySelectorAll<HTMLElement>('[role="dialog"][data-state="open"]'),
  );
  return dialogs.find((dialog) => active && dialog.contains(active)) ?? dialogs[dialogs.length - 1] ?? null;
}

export function menuTargets(layer: HTMLElement): HTMLElement[] {
  return Array.from(layer.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(isMenuTarget);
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

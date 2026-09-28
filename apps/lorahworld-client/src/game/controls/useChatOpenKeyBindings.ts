"use client";

import { useEffect } from "react";
import useChatStore from "@/stores/useChatStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import isTypingIntoField from "@/game/controls/isTypingIntoField";

/**
 * The draft the chat input opens with for a key, or null when the key does not
 * open the chat: T and Enter start an empty message, / starts a command with
 * the slash prefilled.
 */
export function chatOpenDraftForKey(key: string): string | null {
  if (key === "/") {
    return "/";
  }
  if (key === "Enter" || key.toLowerCase() === "t") {
    return "";
  }
  return null;
}

/**
 * Whether the key press is activating a focused control (e.g. a hotbar slot
 * clicked a moment ago), which handles Enter itself.
 */
function isActivatingFocusedControl(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return target.closest("button, summary, a[href], [role='button']") !== null;
}

/**
 * Opens the chat input Minecraft-style: T or Enter starts an empty message, /
 * starts a command with the slash prefilled. Closing and sending are handled by
 * the chat input itself (Esc / Enter).
 */
export function useChatOpenKeyBindings(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (isTypingIntoField(event.target)) {
        return;
      }
      if (useGameMenuOpenStore.getState().open) {
        return;
      }
      if (useInventoryOpenStore.getState().open) {
        return;
      }
      if (useSkillsOpenStore.getState().open) {
        return;
      }
      if (useChatStore.getState().open) {
        return;
      }
      const draft: string | null = chatOpenDraftForKey(event.key);
      if (draft === null) {
        return;
      }
      if (isActivatingFocusedControl(event.target)) {
        return;
      }
      // Keep the keystroke from reaching the page (Firefox binds / to quick
      // find, and the opening key must not leak into the chat input).
      event.preventDefault();
      // Free the mouse so mouse-look pauses while typing.
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
      useChatStore.getState().openChat(draft);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}

export default useChatOpenKeyBindings;

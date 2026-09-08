import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useChatStore from "@/stores/useChatStore";
import isTypingIntoField from "@/game/controls/isTypingIntoField";

/**
 * Whether a key press should be ignored because some other UI owns the
 * keyboard right now (a held repeat, a modifier chord, typing into a field,
 * the game menu, the chat input). Per-key bindings layer their own checks on
 * top — e.g. the inventory and map keys refuse to open over each other.
 */
export default function isKeyboardClaimedElsewhere(
  event: KeyboardEvent,
): boolean {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
    return true;
  }
  if (isTypingIntoField(event.target)) {
    return true;
  }
  if (useGameMenuOpenStore.getState().open) {
    return true;
  }
  if (useChatStore.getState().open) {
    return true;
  }
  return false;
}

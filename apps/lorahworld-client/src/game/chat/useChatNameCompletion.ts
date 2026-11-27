"use client";

import { useRef, type KeyboardEvent } from "react";
import { listOnlineCharacterNames } from "@/game/chat/chat-commands/commands/msg";
import { completePlayerName, type INameCompletion } from "./name-completion";

/**
 * Tab completes a player's name in a chat input (see name-completion.ts),
 * shared by the in-game chat and the lobby's chat panel. Returns the
 * input's keydown handler: it takes the Tab (so focus stays put) and says
 * whether it did.
 */
export function useChatNameCompletion(
  value: string,
  setValue: (value: string) => void,
): (event: KeyboardEvent<HTMLInputElement>) => boolean {
  const previousRef = useRef<INameCompletion | null>(null);
  return (event: KeyboardEvent<HTMLInputElement>): boolean => {
    if (event.key !== "Tab" || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) {
      return false;
    }
    event.preventDefault();
    const completion: INameCompletion | null = completePlayerName(
      value,
      listOnlineCharacterNames(),
      previousRef.current,
    );
    previousRef.current = completion;
    if (completion) {
      setValue(completion.completed);
    }
    return true;
  };
}

export default useChatNameCompletion;

"use client";

import useDebug from "@/hooks/useDebug";
import { useEffect, useRef, useCallback } from "react";

export interface KeyboardState {
  [key: string]: boolean;
}

export function useKeyboardInput() {
  const debug: boolean = useDebug();
  const keysRef = useRef<KeyboardState>({});

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (debug) {
        console.log(`Key pressed: ${event.key}`);
      }
      keysRef.current[event.key.toLowerCase()] = true;
      keysRef.current[event.code] = true;
    }

    function handleKeyUp(event: KeyboardEvent) {
      if (debug) {
        console.log(`Key released: ${event.key}`);
      }
      keysRef.current[event.key.toLowerCase()] = false;
      keysRef.current[event.code] = false;
    }

    // A key released while the page does not have focus (alt-tabbing away
    // mid-sprint, a browser shortcut stealing the keyup) never sends its
    // keyup here, and would otherwise stay held — the character running off
    // on its own. Losing focus lets go of everything instead.
    function releaseAllKeys(): void {
      keysRef.current = {};
    }

    function handleVisibilityChange(): void {
      if (document.visibilityState === "hidden") {
        releaseAllKeys();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", releaseAllKeys);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", releaseAllKeys);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [debug]);

  const isKeyPressed = useCallback((key: string): boolean => {
    return keysRef.current[key.toLowerCase()] || false;
  }, []);

  const getKeys = useCallback((): KeyboardState => {
    return { ...keysRef.current };
  }, []);

  return { isKeyPressed, getKeys };
}

export default useKeyboardInput;

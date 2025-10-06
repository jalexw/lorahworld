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

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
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

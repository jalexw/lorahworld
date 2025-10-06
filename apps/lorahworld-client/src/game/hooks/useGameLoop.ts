"use client";

import { useEffect, useRef } from "react";
import useKeyboardInput from "@/game/controls/useKeyboardInput";
import useMovementControls from "@/game/controls/useMovementControls";
import useDebug from "@/hooks/useDebug";

export function useGameLoop(): void {
  const debug: boolean = useDebug();
  const lastTimeRef = useRef<number>(0);
  const animationFrameRef = useRef<number>(0);
  const { getKeys } = useKeyboardInput();
  const { handleMovement } = useMovementControls();

  useEffect(() => {
    if (debug) {
      console.log("Game loop started");
    }
    const gameLoop = (currentTime: number) => {
      // Calculate delta time in seconds
      const deltaTime = lastTimeRef.current ? (currentTime - lastTimeRef.current) / 1000 : 0;
      lastTimeRef.current = currentTime;

      // Limit delta time to prevent large jumps
      const clampedDeltaTime = Math.min(deltaTime, 1 / 30); // Max 30 FPS minimum

      // Get current keyboard state
      const keys = getKeys();

      // Handle movement
      handleMovement(keys, clampedDeltaTime);

      // Schedule next frame
      animationFrameRef.current = requestAnimationFrame(gameLoop);
    };

    // Start the game loop
    animationFrameRef.current = requestAnimationFrame(gameLoop);

    // Cleanup
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [getKeys, handleMovement]);
}

"use client";

// GameMusic.tsx
//
// The soundtrack (`useGameMusic`): mounted in the scene beside the
// soundscape so it follows the atmosphere frame on the render loop;
// renders nothing.

import type { ReactElement } from "react";
import useGameMusic from "./useGameMusic";

function GameMusic(): ReactElement | null {
  useGameMusic();
  return null;
}

export { GameMusic };
export default GameMusic;

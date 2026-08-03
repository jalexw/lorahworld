"use client";

import useWatchMyCharacters from "@/hooks/useWatchMyCharacters";
import type { ReactNode } from "react";

export default function GameServerCharactersWatcher(): ReactNode {
  useWatchMyCharacters();
  return null;
}

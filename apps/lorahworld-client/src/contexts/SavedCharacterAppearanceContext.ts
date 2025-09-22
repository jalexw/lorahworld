"use client";

import type { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";
import { createContext } from "react";

export const SavedCharacterAppearanceContext = createContext<PlayerAppearanceDefinition | null>(null)
export default SavedCharacterAppearanceContext;

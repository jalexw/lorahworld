"use client";

import type { CharacterAnimationClipsStore } from "@/game/character/CharacterAnimations";
import { createContext } from "react";

export const CharacterAnimationClipsStoreContext = createContext<CharacterAnimationClipsStore<string> | null>(null)
export default CharacterAnimationClipsStoreContext;

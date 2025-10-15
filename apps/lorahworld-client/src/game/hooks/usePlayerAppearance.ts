"use client";

import usePlayerAppearancesStore from "@/stores/usePlayerAppearancesStore";
import {
  DefaultCharacterAppearance,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";

export function usePlayerAppearance(
  username: string,
): PlayerAppearanceDefinition {
  const { appearances } = usePlayerAppearancesStore();
  if (username in appearances && appearances[username]) {
    return appearances[username];
  }
  return DefaultCharacterAppearance;
}

export default usePlayerAppearance;

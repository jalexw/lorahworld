"use client";

import usePlayerAppearancesStore from "@/stores/usePlayerAppearancesStore";
import {
  DefaultCharacterAppearance,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";

export function usePlayerAppearance(
  uid: string,
): PlayerAppearanceDefinition {
  const { appearances } = usePlayerAppearancesStore();
  if (uid in appearances && appearances[uid]) {
    return appearances[uid];
  }
  return DefaultCharacterAppearance;
}

export default usePlayerAppearance;

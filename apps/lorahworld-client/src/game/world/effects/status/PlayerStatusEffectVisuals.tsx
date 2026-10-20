"use client";

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import type { TStatusEffectReadings } from "@lorahworld/common/StatusEffects";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import { usePlayerIsDead } from "@/game/hooks/usePlayerAlive";
import StatusEffectVisuals from "./StatusEffectVisuals";
import { statusEffectVisualKey } from "./status-effect-visuals";
import { getCharacterVisualBody } from "./status-visual-body";

export interface PlayerStatusEffectVisualsProps {
  readonly uid: string;
  readonly appearance: PlayerAppearanceDefinition;
}

/**
 * The buffs on a player, drawn round their character (mount it as a child
 * of the character model, so it follows them and hides with them in first
 * person — a lumen's light still shines). Selects only the set of effects,
 * so the per-tick state broadcasts re-render nothing; the barrier reads its
 * magnitude from a ref kept current by a store subscription. Nothing is
 * drawn while the player lies dead.
 */
export default function PlayerStatusEffectVisuals({
  uid,
  appearance,
}: PlayerStatusEffectVisualsProps): ReactElement | null {
  const visualKey: string = usePlayerStatesStore((state) =>
    statusEffectVisualKey(state.player_states[uid]?.status_effects),
  );
  const dead: boolean = usePlayerIsDead(uid);
  const effectsRef = useRef<TStatusEffectReadings>(undefined);
  const body = useMemo(() => getCharacterVisualBody(appearance), [appearance]);

  useEffect(
    () =>
      usePlayerStatesStore.subscribe(
        (state) => state.player_states[uid]?.status_effects,
        (effects) => {
          effectsRef.current = effects;
        },
        { fireImmediately: true },
      ),
    [uid],
  );

  if (dead) return null;
  return <StatusEffectVisuals visualKey={visualKey} body={body} effectsRef={effectsRef} />;
}

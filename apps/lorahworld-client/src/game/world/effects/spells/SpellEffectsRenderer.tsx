"use client";

import { useMemo, type ReactElement } from "react";
import useSpellEffectsStore, { type SpellVisualEffect } from "@/stores/useSpellEffectsStore";
import { getSpellVisualStyleAs } from "./spell-effect-visuals";
import { SPELL_VISUAL_COMPONENTS } from "./spell-visual-components";

function clearSpellVisualFromStore(effect_id: string): void {
  useSpellEffectsStore.getState().clearSpellVisual(effect_id);
}

/** One spell visual, played by its kind's component in its spell's look. */
function SpellVisual({ effect }: { effect: SpellVisualEffect }): ReactElement {
  const style = useMemo(
    () => getSpellVisualStyleAs(effect.spell_id, effect.kind),
    [effect.spell_id, effect.kind],
  );
  const Visual = SPELL_VISUAL_COMPONENTS[effect.kind];
  return <Visual effect={effect} style={style} onFinished={clearSpellVisualFromStore} />;
}

/**
 * Plays the visuals of the spells that work without a projectile (queued
 * by `useHandleSpellEffectEvents`): the list only changes when one starts
 * or finishes, and each visual animates itself in the frame loop.
 */
export default function SpellEffectsRenderer(): ReactElement {
  const effects = useSpellEffectsStore((state) => state.effects);
  return (
    <>
      {effects.map((effect) => (
        <SpellVisual key={effect.effect_id} effect={effect} />
      ))}
    </>
  );
}

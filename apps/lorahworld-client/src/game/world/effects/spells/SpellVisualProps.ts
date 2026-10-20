import type { SpellVisualEffect } from "@/stores/useSpellEffectsStore";
import type { ISpellVisualStyle } from "./spell-effect-visuals";

/** What every spell visual component is given. */
export interface SpellVisualProps {
  readonly effect: SpellVisualEffect;
  /** Its colors, timing, light and sound (`spell-effect-visuals.ts`). */
  readonly style: ISpellVisualStyle;
  /** Called once it has played out (and as a fallback if frames stop). */
  readonly onFinished: (effect_id: string) => void;
}

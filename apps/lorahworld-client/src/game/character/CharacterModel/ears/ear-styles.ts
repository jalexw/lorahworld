import { validEarStyles, type EarStyle } from "@lorahworld/common/player";
import type { BufferGeometry } from "three";
import { createEarBowlGeometry, createEarGeometry, type EarTip } from "./ear-geometry";

/** How one ear style is drawn (see `ear-geometry.ts`). */
export interface EarStyleDefinition {
  readonly id: EarStyle;
  /** What the editor's button says. */
  readonly label: string;
  readonly description: string;
  readonly tip: EarTip;
  /** The right ear's outside and inner bowl, built once and shared by everyone with the style. */
  readonly getGeometry: () => EarGeometry;
}

export interface EarGeometry {
  readonly outer: BufferGeometry;
  readonly bowl: BufferGeometry;
}

function defineEarStyle(
  id: EarStyle,
  label: string,
  description: string,
  tip: EarTip,
): EarStyleDefinition {
  let cached: EarGeometry | null = null;
  return {
    id,
    label,
    description,
    tip,
    getGeometry: (): EarGeometry => {
      cached ??= { outer: createEarGeometry(tip), bowl: createEarBowlGeometry(tip) };
      return cached;
    },
  };
}

/**
 * Every ear style, keyed by the shared schema's ids: a new id in common's
 * `validEarStyles` is a type error here until it has a definition.
 */
export const EAR_STYLE_REGISTRY: Readonly<Record<EarStyle, EarStyleDefinition>> = {
  round: defineEarStyle("round", "Round", "Small, round ears.", { length: 0, back: 0, flare: 0 }),
  pointed: defineEarStyle("pointed", "Pointed", "Ears with a little point at the top.", {
    length: 0.55,
    back: 0.35,
    flare: 0.12,
  }),
  elf: defineEarStyle("elf", "Elf", "Long ears swept back to a fine point.", {
    length: 1.5,
    back: 1.05,
    flare: 0.3,
  }),
};

/** The styles in the schema's order (the editor's button order). */
export const EAR_STYLES: readonly EarStyleDefinition[] = validEarStyles.map(
  (id: EarStyle): EarStyleDefinition => EAR_STYLE_REGISTRY[id],
);

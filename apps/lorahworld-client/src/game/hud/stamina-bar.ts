export interface StaminaBarFill {
  /** Portion of the bar to fill, clamped to [0, 1]. */
  fraction: number;
  /** Tailwind background class for the filled portion of the bar. */
  colorClassName: string;
}

/**
 * How full the HUD stamina bar should be. Stamina is drawn in yellow while
 * it can pay for a sprint, and dimmed while the player is exhausted — ran
 * dry and cannot sprint until a quarter of it is back (see
 * `SprintStamina.ts` in the common package).
 */
export function getStaminaBarFill(
  stamina: number,
  max_stamina: number,
  exhausted: boolean,
): StaminaBarFill {
  const fraction: number =
    max_stamina > 0 ? Math.min(Math.max(stamina / max_stamina, 0), 1) : 0;

  return { fraction, colorClassName: staminaBarColorClassName(exhausted) };
}

/** The fill's colour: bright while it can pay for a sprint, dimmed while exhausted. */
export function staminaBarColorClassName(exhausted: boolean): string {
  return exhausted ? "bg-yellow-800" : "bg-yellow-300";
}

/** What the bar shows for a stamina reading: kept coarse so it changes only when it visibly would. */
export interface StaminaBarReadout {
  /** Fill width, in whole percent of the bar. */
  width_percent: number;
  /** "37 / 100" */
  label: string;
  /** The label, noting exhaustion — the progressbar's aria-valuetext. */
  valuetext: string;
}

export function getStaminaBarReadout(
  stamina: number,
  max_stamina: number,
  exhausted: boolean,
): StaminaBarReadout {
  const label = `${Math.round(stamina)} / ${Math.round(max_stamina)}`;
  return {
    width_percent: Math.round(getStaminaBarFill(stamina, max_stamina, exhausted).fraction * 100),
    label,
    valuetext: exhausted ? `${label}, exhausted` : label,
  };
}

export default getStaminaBarFill;

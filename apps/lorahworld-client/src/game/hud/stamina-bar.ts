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

  const colorClassName: string = exhausted ? "bg-yellow-800" : "bg-yellow-300";

  return { fraction, colorClassName };
}

export default getStaminaBarFill;

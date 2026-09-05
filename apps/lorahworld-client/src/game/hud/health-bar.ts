export interface HealthBarFill {
  /** Portion of the bar to fill, clamped to [0, 1]. */
  fraction: number;
  /** Tailwind background class for the filled portion of the bar. */
  colorClassName: string;
  /**
   * Portion of the bar (from the left) the active health regeneration will
   * have filled once it finishes, clamped to [fraction, 1]; equals
   * `fraction` when nothing is mending the player.
   */
  regenFraction: number;
}

/**
 * How full the HUD health bar should be and what color to draw it — green
 * while healthy, amber once below half, red when critical — plus how far a
 * food-driven regeneration (`health_regen_remaining`, the health still owed)
 * will take it, drawn as a faint ghost ahead of the fill.
 */
export function getHealthBarFill(
  health: number,
  max_health: number,
  health_regen_remaining: number = 0,
): HealthBarFill {
  const fraction: number =
    max_health > 0 ? Math.min(Math.max(health / max_health, 0), 1) : 0;

  let colorClassName: string;
  if (fraction > 0.5) {
    colorClassName = "bg-green-500";
  } else if (fraction > 0.25) {
    colorClassName = "bg-amber-400";
  } else {
    colorClassName = "bg-red-500";
  }

  const regenFraction: number =
    max_health > 0
      ? Math.min(
          Math.max((health + Math.max(health_regen_remaining, 0)) / max_health, fraction),
          1,
        )
      : 0;

  return { fraction, colorClassName, regenFraction };
}

export default getHealthBarFill;

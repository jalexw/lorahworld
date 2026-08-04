export interface HealthBarFill {
  /** Portion of the bar to fill, clamped to [0, 1]. */
  fraction: number;
  /** Tailwind background class for the filled portion of the bar. */
  colorClassName: string;
}

/**
 * How full the HUD health bar should be and what color to draw it — green
 * while healthy, amber once below half, red when critical.
 */
export function getHealthBarFill(
  health: number,
  max_health: number,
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

  return { fraction, colorClassName };
}

export default getHealthBarFill;

export interface ManaBarFill {
  /** Portion of the bar to fill, clamped to [0, 1]. */
  fraction: number;
  /** Tailwind background class for the filled portion of the bar. */
  colorClassName: string;
}

/**
 * How full the HUD mana bar should be. Mana is always drawn in blue — a
 * brighter shade while there is enough for a fireball, dimmer once nearly
 * drained.
 */
export function getManaBarFill(mana: number, max_mana: number): ManaBarFill {
  const fraction: number =
    max_mana > 0 ? Math.min(Math.max(mana / max_mana, 0), 1) : 0;

  const colorClassName: string =
    fraction > 0.25 ? "bg-blue-500" : "bg-blue-800";

  return { fraction, colorClassName };
}

export default getManaBarFill;

/** One star of the title screen's night sky. */
export interface BackdropStar {
  /** Position as a percentage of the backdrop's width / height. */
  x: number;
  y: number;
  /** Radius in CSS pixels. */
  radius: number;
  /** Peak brightness, in (0, 1]. */
  alpha: number;
}

export interface StarFieldOptions {
  count: number;
  /** Lowest point a star may sit, as a percentage of the height (the sky above the hills). */
  horizon: number;
  /** A source of numbers in [0, 1) — seed it for the same sky on every render. */
  random: () => number;
}

const MIN_RADIUS = 0.6;
const MAX_RADIUS = 1.7;
const MIN_ALPHA = 0.45;

/**
 * Scatter `count` stars over the sky above `horizon`, crowding toward the
 * zenith the way the haze near the horizon hides the faint ones. Pure: the
 * same random stream always gives the same sky, so the server render and the
 * hydrated client agree.
 */
export function generateStarField({
  count,
  horizon,
  random,
}: StarFieldOptions): BackdropStar[] {
  const stars: BackdropStar[] = [];
  for (let i = 0; i < count; i++) {
    const x: number = random() * 100;
    const y: number = random() ** 1.4 * horizon;
    // Most stars are faint pinpricks; a few are bright.
    const size: number = random() ** 3;
    stars.push({
      x: round(x, 2),
      y: round(y, 2),
      radius: round(MIN_RADIUS + size * (MAX_RADIUS - MIN_RADIUS), 2),
      alpha: round(MIN_ALPHA + (1 - MIN_ALPHA) * (0.3 + 0.7 * size), 2),
    });
  }
  return stars;
}

/**
 * The stars as one CSS `background-image`: a tiny soft-edged radial gradient
 * per star. One element per layer of stars keeps the twinkle a single
 * compositor-only opacity animation rather than one per star.
 */
export function starFieldBackgroundImage(
  stars: readonly BackdropStar[],
): string {
  return stars
    .map(
      ({ x, y, radius, alpha }: BackdropStar): string =>
        `radial-gradient(circle ${radius}px at ${x}% ${y}%, ` +
        `rgba(255, 246, 224, ${alpha}) 0%, rgba(255, 246, 224, 0) 100%)`,
    )
    .join(", ");
}

function round(value: number, digits: number): number {
  const scale: number = 10 ** digits;
  return Math.round(value * scale) / scale;
}

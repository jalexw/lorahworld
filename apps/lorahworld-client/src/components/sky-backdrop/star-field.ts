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

/** A star layer's CSS background: one small background tile per star. */
export interface StarFieldBackground {
  backgroundImage: string;
  backgroundSize: string;
  backgroundPosition: string;
  backgroundRepeat: string;
}

/**
 * The stars as one element's background: a soft-edged radial gradient per
 * star, each sized to the star's own diameter and placed on its spot. One
 * element per layer of stars keeps the twinkle a single compositor-only
 * opacity animation rather than one per star.
 *
 * The tiles matter: an unsized background gradient fills the whole element,
 * so every repaint would shade every star across the full viewport. Under
 * software rendering that cost the loading screen about 15 CPU-seconds (and
 * 8-9 s) per game join; sized tiles shade a few pixels each.
 */
export function starFieldBackground(
  stars: readonly BackdropStar[],
): StarFieldBackground {
  const images: string[] = [];
  const sizes: string[] = [];
  const positions: string[] = [];
  for (const { x, y, radius, alpha } of stars) {
    const size: number = round(2 * radius, 2);
    images.push(
      `radial-gradient(circle closest-side, ` +
        `rgba(255, 246, 224, ${alpha}) 0%, rgba(255, 246, 224, 0) 100%)`,
    );
    sizes.push(`${size}px ${size}px`);
    positions.push(`${tileOffset(x, size)} ${tileOffset(y, size)}`);
  }
  return {
    backgroundImage: images.join(", "),
    backgroundSize: sizes.join(", "),
    backgroundPosition: positions.join(", "),
    backgroundRepeat: "no-repeat",
  };
}

/**
 * A `background-position` coordinate that centres a `size`-px tile on
 * `percent`% of the element. A percentage positions a tile within the
 * element minus the tile, so it is shifted back by the difference.
 */
export function tileOffset(percent: number, size: number): string {
  const shift: number = round(size * (percent / 100 - 0.5), 2);
  return `calc(${percent}% + ${shift}px)`;
}

function round(value: number, digits: number): number {
  const scale: number = 10 ** digits;
  return Math.round(value * scale) / scale;
}

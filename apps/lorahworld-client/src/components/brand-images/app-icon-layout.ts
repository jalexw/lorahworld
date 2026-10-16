/**
 * Home screen icons: `apple-touch` for iOS (which rounds the corners itself
 * and fills any transparency with black, hence an opaque tile) and
 * `maskable` for the web app manifest (Android crops it to its own shape,
 * keeping only the circle in the middle 80% for certain).
 */
export type AppIconPurpose = "apple-touch" | "maskable";

/**
 * How much of the tile the unicorn fills. The unicorn of `app/icon.png` runs
 * off its right and bottom edges (the mane and the neck), so it is anchored
 * to the tile's bottom-right corner and those cuts fall on the tile's edges;
 * the maskable one is smaller to bring the horn inside the safe zone.
 */
export const APP_ICON_UNICORN_SHARE: Readonly<Record<AppIconPurpose, number>> = {
  "apple-touch": 0.84,
  maskable: 0.68,
};

/** Where the horn's tip is in `app/icon.png`, as a share of its side. */
export const UNICORN_HORN_TIP_SHARE = 0.006;

/** The maskable icon's safe zone: a circle of 40% of the side about the middle. */
export const MASKABLE_SAFE_ZONE_RADIUS_SHARE = 0.4;

export interface AppIconUnicornBox {
  /** The unicorn image's side, in pixels. */
  side: number;
  /** Its top and left edge (it is square and in the bottom-right corner). */
  offset: number;
}

/** Where the unicorn sits on a `size` × `size` icon tile. */
export function appIconUnicornBox(
  size: number,
  purpose: AppIconPurpose,
): AppIconUnicornBox {
  const side: number = Math.round(size * APP_ICON_UNICORN_SHARE[purpose]);
  return { side, offset: size - side };
}

/** The horn's tip on the tile: the unicorn's top-left-most point. */
export function appIconHornTip(size: number, purpose: AppIconPurpose): number {
  const { side, offset } = appIconUnicornBox(size, purpose);
  return offset + side * UNICORN_HORN_TIP_SHARE;
}

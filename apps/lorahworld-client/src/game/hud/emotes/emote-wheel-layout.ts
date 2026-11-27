// emote-wheel-layout.ts
//
// Where each emote sits on the emote menu's wheel (pure): evenly round a
// circle from the top, clockwise, as percentages of the wheel's box.

export interface IWheelSpot {
  /** Centre of the spot, as % of the wheel's width from its left. */
  left_percent: number;
  /** Centre of the spot, as % of the wheel's height from its top. */
  top_percent: number;
}

/** The `index`th of `count` spots, `radius_percent` out from the centre. */
export function emoteWheelSpot(index: number, count: number, radius_percent: number = 38): IWheelSpot {
  const angle: number = -Math.PI / 2 + (index / count) * Math.PI * 2;
  return {
    left_percent: 50 + Math.cos(angle) * radius_percent,
    top_percent: 50 + Math.sin(angle) * radius_percent,
  };
}

/** The emote a number key picks: "1" the first … ; null for any other key. */
export function emoteIndexForKey(key: string, count: number): number | null {
  if (!/^[1-9]$/.test(key)) {
    return null;
  }
  const index: number = Number(key) - 1;
  return index < count ? index : null;
}

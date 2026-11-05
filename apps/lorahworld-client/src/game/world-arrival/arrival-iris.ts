// arrival-iris.ts
//
// The iris over the screen as the player arrives: the night blue of the
// title screen closing the view to a round opening, with a faint gold rim
// on its edge, that widens out past the corners and fades away
// (`hud/ArrivalIris.tsx` paints it). One radial gradient, its stops as
// shares of the way from the centre to a corner, so it fits every screen
// shape. With reduced motion it does not open: it only fades, a still
// vignette. Pure.

/** The opening's radius, as a percentage of the way to a corner: closed, and open past the corners. */
export const ARRIVAL_IRIS_CLOSED_PERCENT = 14 as const satisfies number;
export const ARRIVAL_IRIS_OPEN_PERCENT = 110 as const satisfies number;

/** With reduced motion, the still vignette's opening. */
export const ARRIVAL_IRIS_STILL_PERCENT = 55 as const satisfies number;

/** The theme's night blue (`background`) and gold (`primary`), as RGB. */
const NIGHT = "11, 14, 26";
const GOLD = "212, 169, 79";

/** How wide the gold rim and the fall into the night are, in the same percentages, and the rim's strength. */
const RIM_PERCENT = 5;
const FALLOFF_PERCENT = 26;
const RIM_ALPHA = 0.12;

export interface IArrivalIrisStyle {
  readonly background: string;
  readonly opacity: number;
}

function smoothstep(from: number, to: number, value: number): number {
  const t: number = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** The iris's look when it has opened `iris` of the way (0 closed, 1 open and gone). */
export function arrivalIrisStyle(iris: number, reduced_motion: boolean = false): IArrivalIrisStyle {
  const open: number = Math.min(1, Math.max(0, iris));
  const radius: number = reduced_motion
    ? ARRIVAL_IRIS_STILL_PERCENT
    : ARRIVAL_IRIS_CLOSED_PERCENT + (ARRIVAL_IRIS_OPEN_PERCENT - ARRIVAL_IRIS_CLOSED_PERCENT) * open;
  const stop = (percent: number): string => `${percent.toFixed(2)}%`;
  const background: string =
    "radial-gradient(circle farthest-corner at 50% 50%, " +
    `rgba(${NIGHT}, 0) ${stop(radius)}, ` +
    `rgba(${GOLD}, ${RIM_ALPHA}) ${stop(radius + RIM_PERCENT)}, ` +
    `rgba(${NIGHT}, 0.97) ${stop(radius + FALLOFF_PERCENT)})`;
  // Gone by the time it is open; with reduced motion, fading all the way
  const opacity: number = reduced_motion ? 1 - open : 1 - smoothstep(0.6, 1, open);
  return { background, opacity };
}

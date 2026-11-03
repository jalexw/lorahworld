// held-light.ts
//
// The light an item gives off while a character holds it — a torch's warm,
// flickering glow lighting the ground and the walls round its bearer, for
// the holder and for everyone who sees them. Data on the item type
// (`ItemTypeDefinition.held_light`): the client hangs a light at the item's
// flame or lantern while it is in a hand (its own player's, another
// player's, a mob's), and the wiki says how far it reaches. Adding a
// lantern is an item type with one of these.

export interface IHeldItemLight {
  /** The light's colour (sRGB hex). */
  readonly color: `#${string}`;
  /** How far it reaches, in world units. */
  readonly radius: number;
  /** How bright it burns at night (the renderer's point light intensity). */
  readonly intensity: number;
  /**
   * How quickly it fades with distance (the renderer's decay exponent: 2
   * falls off like real light, lower carries further out to its radius).
   */
  readonly decay: number;
  /** How much it flickers, as a share of its brightness (0 for a steady light). */
  readonly flicker: number;
}

/**
 * A burning torch: warm, lighting the ground a dozen blocks round its
 * bearer (carried further than a campfire's, gentler up close), never
 * quite still.
 */
export const TORCH_LIGHT: IHeldItemLight = {
  color: "#ffb35c",
  radius: 12,
  intensity: 5,
  decay: 1,
  flicker: 0.15,
};

/**
 * A lantern carried in the hand: a steadier, softer gold than a torch —
 * the flame sits safe behind glass, so it barely wavers — reaching nearly
 * as far.
 */
export const LANTERN_LIGHT: IHeldItemLight = {
  color: "#ffc978",
  radius: 10,
  intensity: 4,
  decay: 1,
  flicker: 0.04,
};

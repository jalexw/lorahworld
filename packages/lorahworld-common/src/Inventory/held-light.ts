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
  /** How bright it burns (the renderer's point light intensity). */
  readonly intensity: number;
  /** How much it flickers, as a share of its brightness (0 for a steady light). */
  readonly flicker: number;
}

/** A burning torch: warm, a dozen blocks round its bearer, never quite still. */
export const TORCH_LIGHT: IHeldItemLight = {
  color: "#ffb35c",
  radius: 12,
  intensity: 7,
  flicker: 0.15,
};

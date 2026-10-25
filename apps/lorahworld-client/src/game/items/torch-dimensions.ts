// torch-dimensions.ts
//
// The torch's measurements in its own space (the held-item convention: grip
// at the origin, length up +Y), shared by its model, its silhouette in the
// clearance tests and the light it carries (which hangs in its flame).

/** The wooden handle: its length, and how much of it is below the hand. */
export const TORCH_HANDLE_LENGTH = 0.56 as const satisfies number;
export const TORCH_BELOW_GRIP = 0.16 as const satisfies number;
export const TORCH_HANDLE_TOP_Y: number = TORCH_HANDLE_LENGTH - TORCH_BELOW_GRIP;

/** The pitch-soaked wrapping round the head of the handle. */
export const TORCH_WRAP_RADIUS = 0.052 as const satisfies number;
export const TORCH_WRAP_HEIGHT = 0.13 as const satisfies number;

/** Where the flame stands, how wide and how tall. */
export const TORCH_FLAME_BASE_Y: number = TORCH_HANDLE_TOP_Y + 0.07;
export const TORCH_FLAME_RADIUS = 0.075 as const satisfies number;
export const TORCH_FLAME_HEIGHT = 0.22 as const satisfies number;
/** The middle of the flame: where its light hangs. */
export const TORCH_FLAME_CENTER_Y: number = TORCH_FLAME_BASE_Y + TORCH_FLAME_HEIGHT * 0.35;
/** The flame's tip. */
export const TORCH_TOP_Y: number = TORCH_FLAME_BASE_Y + TORCH_FLAME_HEIGHT;

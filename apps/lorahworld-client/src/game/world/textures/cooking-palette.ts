// cooking-palette.ts
//
// The colours of the campfire's dishes, shared by their hotbar icons
// (cooking-sprites.ts) and their held models
// (`game/items/cooking/CookingModels.tsx`), so a loaf in the hand is the
// loaf on the hotbar.

/** Bread: a golden crust, browner where it baked deepest, the pale crumb in its scores. */
export const BREAD_CRUST_COLOR = "#D8A050" as const satisfies string;
export const BREAD_CRUST_DARK_COLOR = "#B07A38" as const satisfies string;
export const BREAD_CRUMB_COLOR = "#F6D898" as const satisfies string;

/** Pastry: the golden crust of a tart or a pie. */
export const PASTRY_COLOR = "#E6B870" as const satisfies string;
export const PASTRY_DARK_COLOR = "#C48E4C" as const satisfies string;

/** A berry tart's filling, and the honey glaze catching the light on it. */
export const TART_BERRY_COLOR = "#C8364E" as const satisfies string;
export const TART_GLAZE_COLOR = "#F07888" as const satisfies string;

/** Pumpkin pie's spiced filling and the dollop of cream on top. */
export const PIE_FILLING_COLOR = "#E8893A" as const satisfies string;
export const PIE_FILLING_DARK_COLOR = "#C96A26" as const satisfies string;
export const PIE_CREAM_COLOR = "#FFF4E2" as const satisfies string;

/** Mushroom stew: the wooden bowl, the stew in it, and a mushroom cap with its spots. */
export const STEW_BOWL_COLOR = "#A8784A" as const satisfies string;
export const STEW_BOWL_DARK_COLOR = "#7E5634" as const satisfies string;
export const STEW_COLOR = "#B8743E" as const satisfies string;
export const STEW_MUSHROOM_COLOR = "#D9483A" as const satisfies string;
export const STEW_MUSHROOM_SPOT_COLOR = "#FFF2E6" as const satisfies string;

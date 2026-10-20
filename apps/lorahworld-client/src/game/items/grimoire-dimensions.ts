// grimoire-dimensions.ts — the held book's measurements (grip at the
// origin, the book standing up +Y from the fist that holds its lower edge,
// its covers facing ±Z): what `GrimoireModel` draws and
// `held-item-silhouettes` checks.

export const GRIMOIRE_HEIGHT = 0.2;
export const GRIMOIRE_WIDTH = 0.15;
/** Cover to cover. */
export const GRIMOIRE_THICKNESS = 0.05;
export const GRIMOIRE_COVER_THICKNESS = 0.008;
/** How far below the grip the book's lower edge sits, inside the fist. */
export const GRIMOIRE_BELOW_GRIP = 0.035;
/** The middle of the book. */
export const GRIMOIRE_CENTER_Y: number = GRIMOIRE_HEIGHT / 2 - GRIMOIRE_BELOW_GRIP;
/** The side of the emblem stamped on each cover. */
export const GRIMOIRE_EMBLEM_SIZE = 0.09;

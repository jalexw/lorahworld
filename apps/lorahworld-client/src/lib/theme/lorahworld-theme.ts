import {
  createThemeOverrideStyle,
  type ThemeOverrides,
  type ThemeTokenID,
} from "@schemavaults/theme/tokens";

/**
 * Lorahworld's palette: night and gilt. Every page — the title screen, the
 * loading screen, the lobby's dashboard and the dialogs over the game (game
 * menu, inventory, skills, map) — draws from the same `@schemavaults/theme`
 * tokens, so recolouring them here is what makes the menus around the game
 * match the game's own dark, translucent HUD.
 *
 * The client always renders in dark mode (`<html class="dark">`), so only
 * the dark scope is set. Backgrounds are the deep blue of the overworld's
 * night sky lifted a shade for legibility, text is parchment, and the
 * actions are gold, with crimson for danger.
 */
export const LORAHWORLD_DARK_PALETTE = {
  background: "#0b0e1a",
  foreground: "#ece3cf",
  card: "#131729",
  "card-foreground": "#ece3cf",
  popover: "#131729",
  "popover-foreground": "#ece3cf",
  primary: "#d4a94f",
  "primary-foreground": "#1c1407",
  secondary: "#20253d",
  "secondary-foreground": "#ece3cf",
  muted: "#1a1e33",
  "muted-foreground": "#a89f8c",
  accent: "#2a2a44",
  "accent-foreground": "#f2d898",
  destructive: "#9b2a2f",
  "destructive-foreground": "#fbeee4",
  border: "#3b3427",
  input: "#4d4231",
  ring: "#d4a94f",
  sidebar: "#0e1120",
  "sidebar-foreground": "#ece3cf",
  "sidebar-primary": "#d4a94f",
  "sidebar-primary-foreground": "#1c1407",
  "sidebar-accent": "#1d2136",
  "sidebar-accent-foreground": "#f2d898",
  "sidebar-border": "#2c281f",
  "sidebar-ring": "#d4a94f",
  "sidebar-active-start": "#d4a94f",
  "sidebar-active-end": "#9b2a2f",
} as const satisfies Partial<Record<ThemeTokenID, `#${string}`>>;

export const LORAHWORLD_THEME_OVERRIDES: ThemeOverrides = {
  dark: LORAHWORLD_DARK_PALETTE,
};

/**
 * The palette as the `--sv-theme-dark-*` custom properties `globals.css`
 * reads, for the <html> element's `style`. Built once: the palette is static
 * and the helper validates every value (it throws on one a token can't take).
 */
export const LORAHWORLD_THEME_STYLE: Readonly<Record<`--${string}`, string>> =
  Object.freeze(createThemeOverrideStyle(LORAHWORLD_THEME_OVERRIDES));

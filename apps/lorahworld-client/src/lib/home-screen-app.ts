// home-screen-app.ts
//
// Whether the game was opened from its icon on the home screen (an Apple
// web app on an iPhone, an installed web app elsewhere) rather than in a
// browser tab. Opened that way it already has the whole screen — the web
// app manifest (app/manifest.ts) drops the browser's bars — so nothing
// offers to go fullscreen or to add the game to the home screen.
//
// Pure over what the browser reports, so it is unit tested; the hook
// (hooks/useHomeScreenApp.ts) reads the real window.

/**
 * The display modes a home screen launch gets: the manifest asks for
 * `fullscreen`, and iOS opens Apple web apps `standalone`. A browser tab is
 * `browser`. (A page made fullscreen may also report `fullscreen` — it
 * wants no offer either.)
 */
export const HOME_SCREEN_APP_DISPLAY_MODE_MEDIA_QUERY =
  "(display-mode: fullscreen), (display-mode: standalone)" as const;

export interface IHomeScreenAppSignals {
  /**
   * `navigator.standalone`: true in an Apple web app (iOS Safari's own
   * flag, older than display-mode support), false in a Safari tab,
   * undefined in other browsers.
   */
  navigatorStandalone: boolean | undefined;
  /** Whether HOME_SCREEN_APP_DISPLAY_MODE_MEDIA_QUERY matches. */
  displayModeMatches: boolean;
}

/** Whether the page was launched from the home screen, from either signal. */
export function isHomeScreenApp(signals: IHomeScreenAppSignals): boolean {
  return signals.navigatorStandalone === true || signals.displayModeMatches;
}

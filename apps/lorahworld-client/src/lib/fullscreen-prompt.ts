// fullscreen-prompt.ts
//
// Which offer of the whole screen a player gets (game/hud/touch/
// FullscreenPrompt.tsx), if any. Only on a phone-sized screen, where the
// browser's bars take a good part of it, and never once the game was
// opened from the home screen (it already has the screen) or the player
// waved the offer away. Where the browser has the Fullscreen API it is
// one tap; where it has none (every iPhone browser) the way is adding the
// game to the home screen, so the player is shown how.

export type FullscreenPromptKind = "fullscreen" | "home-screen";

export interface IFullscreenPromptInputs {
  /** PHONE_SIZE_MEDIA_QUERY matches. */
  phoneSized: boolean;
  /** Launched from the home screen (lib/home-screen-app.ts). */
  homeScreenApp: boolean;
  /** The browser has the Fullscreen API for pages. */
  fullscreenSupported: boolean;
  /** The page is fullscreen right now. */
  fullscreenActive: boolean;
  /** The player dismissed the offer this visit. */
  dismissed: boolean;
}

export function resolveFullscreenPrompt(
  inputs: IFullscreenPromptInputs,
): FullscreenPromptKind | null {
  if (!inputs.phoneSized || inputs.homeScreenApp || inputs.dismissed) {
    return null;
  }
  if (inputs.fullscreenSupported) {
    return inputs.fullscreenActive ? null : "fullscreen";
  }
  return "home-screen";
}

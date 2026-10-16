import { describe, expect, test } from "bun:test";
import {
  resolveFullscreenPrompt,
  type IFullscreenPromptInputs,
} from "./fullscreen-prompt";

/** An iPhone browser tab: phone-sized, no Fullscreen API. */
const IPHONE_TAB: IFullscreenPromptInputs = {
  phoneSized: true,
  homeScreenApp: false,
  fullscreenSupported: false,
  fullscreenActive: false,
  dismissed: false,
};

/** An Android browser tab: phone-sized, with the Fullscreen API. */
const ANDROID_TAB: IFullscreenPromptInputs = {
  ...IPHONE_TAB,
  fullscreenSupported: true,
};

describe("resolveFullscreenPrompt", () => {
  test("an iPhone tab is shown how to add the game to the home screen", () => {
    expect(resolveFullscreenPrompt(IPHONE_TAB)).toBe("home-screen");
  });

  test("a browser with the Fullscreen API is offered fullscreen instead", () => {
    expect(resolveFullscreenPrompt(ANDROID_TAB)).toBe("fullscreen");
    expect(resolveFullscreenPrompt({ ...ANDROID_TAB, fullscreenActive: true })).toBeNull();
  });

  test("nothing once the game was opened from the home screen", () => {
    expect(resolveFullscreenPrompt({ ...IPHONE_TAB, homeScreenApp: true })).toBeNull();
    expect(resolveFullscreenPrompt({ ...ANDROID_TAB, homeScreenApp: true })).toBeNull();
  });

  test("nothing on a screen bigger than a phone's", () => {
    expect(resolveFullscreenPrompt({ ...IPHONE_TAB, phoneSized: false })).toBeNull();
    expect(resolveFullscreenPrompt({ ...ANDROID_TAB, phoneSized: false })).toBeNull();
  });

  test("nothing once dismissed", () => {
    expect(resolveFullscreenPrompt({ ...IPHONE_TAB, dismissed: true })).toBeNull();
    expect(resolveFullscreenPrompt({ ...ANDROID_TAB, dismissed: true })).toBeNull();
  });
});

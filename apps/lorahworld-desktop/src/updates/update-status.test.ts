import { describe, expect, test } from "bun:test";
import type { UpdateMode } from "./update-mode";
import {
  decideDownloadsRequest,
  isPlayingPage,
  versionToPrompt,
  type UpdateStatus,
} from "./update-status";

const INSTALL: UpdateMode = { kind: "install" };
const NOTIFY: UpdateMode = { kind: "notify", reason: "portable" };
const OFF: UpdateMode = { kind: "off", reason: "source" };
const LOBBY = "https://lorahworld.example/game/lobby";
const PLAY = "https://lorahworld.example/game/play";

describe("isPlayingPage", () => {
  test("the game itself, online or offline", () => {
    expect(isPlayingPage(PLAY)).toBe(true);
    expect(isPlayingPage(`${PLAY}/`)).toBe(true);
    expect(isPlayingPage(`${PLAY}?world=1`)).toBe(true);
    expect(isPlayingPage("https://lorahworld.example/play-offline")).toBe(true);
    expect(isPlayingPage("https://lorahworld.example/play-offline.html")).toBe(true);
  });

  test("not the pages around it", () => {
    for (const url of [LOBBY, "https://lorahworld.example/", "https://lorahworld.example/game/player", "", "nope"]) {
      expect(isPlayingPage(url)).toBe(false);
    }
  });
});

describe("versionToPrompt", () => {
  const none = new Set<string>();
  const downloaded: UpdateStatus = { phase: "downloaded", version: "1.2.0" };
  const available: UpdateStatus = { phase: "available", version: "1.2.0" };

  test("a downloaded update is offered outside play, once", () => {
    expect(versionToPrompt(INSTALL, downloaded, { pageUrl: LOBBY, prompted: none })).toBe("1.2.0");
    expect(versionToPrompt(INSTALL, downloaded, { pageUrl: PLAY, prompted: none })).toBeNull();
    expect(versionToPrompt(INSTALL, downloaded, { pageUrl: LOBBY, prompted: new Set(["1.2.0"]) })).toBeNull();
  });

  test("installing: not before the download is done", () => {
    expect(versionToPrompt(INSTALL, available, { pageUrl: LOBBY, prompted: none })).toBeNull();
    expect(
      versionToPrompt(INSTALL, { phase: "downloading", version: "1.2.0", percent: 40 }, { pageUrl: LOBBY, prompted: none }),
    ).toBeNull();
  });

  test("notifying: as soon as the version is known", () => {
    expect(versionToPrompt(NOTIFY, available, { pageUrl: LOBBY, prompted: none })).toBe("1.2.0");
    expect(versionToPrompt(NOTIFY, available, { pageUrl: PLAY, prompted: none })).toBeNull();
  });

  test("never when off, or with nothing new", () => {
    expect(versionToPrompt(OFF, downloaded, { pageUrl: LOBBY, prompted: none })).toBeNull();
    expect(versionToPrompt(INSTALL, { phase: "up-to-date" }, { pageUrl: LOBBY, prompted: none })).toBeNull();
  });
});

describe("decideDownloadsRequest", () => {
  test("installing: restart into a downloaded update, or say it is on its way", () => {
    expect(decideDownloadsRequest(INSTALL, { phase: "downloaded", version: "2.0.0" })).toEqual({
      kind: "offer-restart",
      version: "2.0.0",
    });
    expect(decideDownloadsRequest(INSTALL, { phase: "downloading", version: "2.0.0", percent: 12 })).toEqual({
      kind: "report-download",
      version: "2.0.0",
      percent: 12,
    });
    expect(decideDownloadsRequest(INSTALL, { phase: "available", version: "2.0.0" })).toEqual({
      kind: "report-download",
      version: "2.0.0",
      percent: null,
    });
  });

  test("otherwise the site's downloads page", () => {
    for (const status of [
      { phase: "idle" },
      { phase: "checking" },
      { phase: "up-to-date" },
      { phase: "failed", message: "offline" },
    ] as UpdateStatus[]) {
      expect(decideDownloadsRequest(INSTALL, status)).toEqual({ kind: "open-downloads-page" });
    }
    expect(decideDownloadsRequest(NOTIFY, { phase: "available", version: "2.0.0" })).toEqual({
      kind: "open-downloads-page",
    });
    expect(decideDownloadsRequest(OFF, { phase: "downloaded", version: "2.0.0" })).toEqual({
      kind: "open-downloads-page",
    });
  });
});

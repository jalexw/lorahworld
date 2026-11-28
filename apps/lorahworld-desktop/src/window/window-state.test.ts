import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  DEFAULT_WINDOW_STATE,
  WINDOW_STATE_FILE,
  loadWindowState,
  parseWindowState,
  resolveInitialFullscreen,
  saveWindowState,
} from "./window-state";

const directories: string[] = [];
async function temporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(path.join(os.tmpdir(), "lorahworld-desktop-window-"));
  directories.push(directory);
  return directory;
}

afterAll(async () => {
  await Promise.all(directories.map((directory) => rm(directory, { recursive: true, force: true })));
});

describe("parseWindowState", () => {
  test("a game opens fullscreen until the player says otherwise", () => {
    expect(DEFAULT_WINDOW_STATE).toEqual({ fullscreen: true });
    expect(parseWindowState(null)).toEqual(DEFAULT_WINDOW_STATE);
  });

  test("reads what was saved", () => {
    expect(parseWindowState('{"fullscreen":false}')).toEqual({ fullscreen: false });
  });

  test("anything unreadable is the default", () => {
    for (const json of ["", "{", "null", "[]", '{"fullscreen":"no"}', '{"other":1}']) {
      expect(parseWindowState(json)).toEqual(DEFAULT_WINDOW_STATE);
    }
  });
});

describe("resolveInitialFullscreen", () => {
  test("the launch's own choice wins over what was remembered", () => {
    expect(resolveInitialFullscreen(null, { fullscreen: false })).toBe(false);
    expect(resolveInitialFullscreen(true, { fullscreen: false })).toBe(true);
    expect(resolveInitialFullscreen(false, { fullscreen: true })).toBe(false);
  });
});

describe("loadWindowState / saveWindowState", () => {
  test("a first launch has nothing saved", async () => {
    expect(await loadWindowState(await temporaryDirectory())).toEqual(DEFAULT_WINDOW_STATE);
  });

  test("what is saved is loaded back, creating the directory if needed", async () => {
    const directory = path.join(await temporaryDirectory(), "not", "there", "yet");
    await saveWindowState(directory, { fullscreen: false });
    expect(await loadWindowState(directory)).toEqual({ fullscreen: false });
  });

  test("a torn file does not stop the app from opening", async () => {
    const directory = await temporaryDirectory();
    await writeFile(path.join(directory, WINDOW_STATE_FILE), '{"fullscr');
    expect(await loadWindowState(directory)).toEqual(DEFAULT_WINDOW_STATE);
  });
});

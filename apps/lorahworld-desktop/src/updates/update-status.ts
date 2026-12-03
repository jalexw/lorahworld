// update-status.ts
//
// Where the updater has got to, and the decisions that follow from it: when
// to ask the player about a new version — once per version, and never in
// the middle of play — and what the app's own /downloads link does (a
// refused app's "Update" button, see navigation/navigation-policy.ts).

import type { UpdateMode } from "./update-mode";

export type UpdateStatus =
  | { phase: "idle" }
  | { phase: "checking" }
  | { phase: "up-to-date" }
  /** A newer version is out: downloading (install mode), or to be offered (notify mode). */
  | { phase: "available"; version: string }
  | { phase: "downloading"; version: string; percent: number }
  /** Downloaded and ready: installed on quit, or at once on a restart. */
  | { phase: "downloaded"; version: string }
  | { phase: "failed"; message: string };

/** The pages that are the game itself: a dialog there would break into play. */
const PLAYING_PATHS: readonly string[] = ["/game/play", "/play-offline"];

/** Whether the game's window, showing `url`, is in the middle of play. */
export function isPlayingPage(url: string): boolean {
  let pathname: string;
  try {
    pathname = new URL(url).pathname;
  } catch {
    return false;
  }
  const page: string = pathname.replace(/(\.html|\/)$/, "");
  return PLAYING_PATHS.includes(page);
}

export interface PromptContext {
  /** The page the game's window shows. */
  pageUrl: string;
  /** The versions already asked about in this run: the answer stands. */
  prompted: ReadonlySet<string>;
}

/**
 * The version to ask the player about now, if any: a downloaded update to
 * restart into (install mode), or a new version to download (notify mode).
 */
export function versionToPrompt(
  mode: UpdateMode,
  status: UpdateStatus,
  { pageUrl, prompted }: PromptContext,
): string | null {
  const ready: boolean =
    (mode.kind === "install" && status.phase === "downloaded") ||
    (mode.kind === "notify" && status.phase === "available");
  if (!ready || !("version" in status) || prompted.has(status.version) || isPlayingPage(pageUrl)) {
    return null;
  }
  return status.version;
}

export type DownloadsRequestAction =
  /** The update is here: offer to restart into it. */
  | { kind: "offer-restart"; version: string }
  /** The update is on its way: say so. */
  | { kind: "report-download"; version: string; percent: number | null }
  /** Nothing in hand: the site's downloads page, in the player's browser. */
  | { kind: "open-downloads-page" };

/** What following a link to /downloads does in the app, given the updater's state. */
export function decideDownloadsRequest(mode: UpdateMode, status: UpdateStatus): DownloadsRequestAction {
  if (mode.kind !== "install") {
    return { kind: "open-downloads-page" };
  }
  switch (status.phase) {
    case "downloaded":
      return { kind: "offer-restart", version: status.version };
    case "downloading":
      return { kind: "report-download", version: status.version, percent: status.percent };
    case "available":
      return { kind: "report-download", version: status.version, percent: null };
    default:
      return { kind: "open-downloads-page" };
  }
}

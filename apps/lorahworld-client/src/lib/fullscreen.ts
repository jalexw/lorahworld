// fullscreen.ts
//
// The browser's Fullscreen API, with the WebKit-prefixed names older Safari
// builds still use, resolved once into one shape. Phone browsers spend a
// good part of a short screen on their own chrome, so the game offers to
// take the whole screen (and, once it has it, asks for landscape). iPhones
// have no Fullscreen API for pages at all — there `supported` is false and
// the offer shows how to add the game to the home screen instead, where the
// web app manifest's fullscreen display mode covers them
// (lib/fullscreen-prompt.ts).
//
// `resolveFullscreenApi` is pure over a document-like object, so the
// prefix handling is unit tested; the browser-facing helpers below it read
// the real `document`.

/** The parts of an element the Fullscreen API lives on, prefixed or not. */
export interface IFullscreenElement {
  requestFullscreen?: (options?: FullscreenOptions) => Promise<void> | void;
  webkitRequestFullscreen?: () => Promise<void> | void;
}

/** The parts of a document the Fullscreen API lives on, prefixed or not. */
export interface IFullscreenDocument {
  fullscreenEnabled?: boolean;
  webkitFullscreenEnabled?: boolean;
  fullscreenElement?: Element | null;
  webkitFullscreenElement?: Element | null;
  exitFullscreen?: () => Promise<void> | void;
  webkitExitFullscreen?: () => Promise<void> | void;
  documentElement?: IFullscreenElement | null;
}

export interface IFullscreenApi {
  /** Whether this document can be shown fullscreen at all. */
  readonly supported: boolean;
  /** Whether something in this document is fullscreen right now. */
  isActive: () => boolean;
  /** Make the whole document fullscreen (needs a user gesture). */
  request: () => Promise<void>;
  /** Leave fullscreen. */
  exit: () => Promise<void>;
  /** The event the document fires when fullscreen is entered or left. */
  readonly changeEventName: "fullscreenchange" | "webkitfullscreenchange";
}

/** Resolve the Fullscreen API on a document, standard names first. */
export function resolveFullscreenApi(
  doc: IFullscreenDocument | null | undefined,
): IFullscreenApi {
  const root: IFullscreenElement | null = doc?.documentElement ?? null;
  const standard: boolean =
    typeof root?.requestFullscreen === "function" &&
    typeof doc?.exitFullscreen === "function";
  const prefixed: boolean =
    !standard &&
    typeof root?.webkitRequestFullscreen === "function" &&
    typeof doc?.webkitExitFullscreen === "function";
  // A browser that has the methods but reports fullscreen disabled (an
  // iframe without the allow attribute) cannot use them either
  const enabled: boolean =
    (standard && doc?.fullscreenEnabled !== false) ||
    (prefixed && doc?.webkitFullscreenEnabled !== false);

  return {
    supported: enabled,
    changeEventName: prefixed ? "webkitfullscreenchange" : "fullscreenchange",
    isActive: (): boolean => {
      if (!doc) {
        return false;
      }
      const element = standard
        ? doc.fullscreenElement
        : prefixed
          ? doc.webkitFullscreenElement
          : null;
      return element !== null && element !== undefined;
    },
    request: async (): Promise<void> => {
      if (!enabled || !root) {
        return;
      }
      if (standard) {
        await root.requestFullscreen?.({ navigationUI: "hide" });
      } else {
        await root.webkitRequestFullscreen?.();
      }
    },
    exit: async (): Promise<void> => {
      if (!doc) {
        return;
      }
      if (standard) {
        await doc.exitFullscreen?.();
      } else if (prefixed) {
        await doc.webkitExitFullscreen?.();
      }
    },
  };
}

/** The screen orientation lock, where the browser offers one. */
interface IOrientationLock {
  lock?: (orientation: "landscape") => Promise<void>;
}

/**
 * Ask for landscape — a phone held upright squeezes the game into a thin
 * column. Browsers only honour the lock while fullscreen, and some never
 * do, so a refusal is ignored.
 */
export async function lockLandscapeOrientation(): Promise<void> {
  if (typeof screen === "undefined") {
    return;
  }
  const orientation = screen.orientation as IOrientationLock | undefined;
  if (typeof orientation?.lock !== "function") {
    return;
  }
  try {
    await orientation.lock("landscape");
  } catch {
    // Not fullscreen, not supported, or the device refused: the game is
    // playable upright too.
  }
}

let browserApi: IFullscreenApi | null = null;

/** The Fullscreen API of the page's document (unsupported during SSR). */
export function getFullscreenApi(): IFullscreenApi {
  if (!browserApi) {
    browserApi = resolveFullscreenApi(
      typeof document === "undefined"
        ? null
        : (document as unknown as IFullscreenDocument),
    );
  }
  return browserApi;
}

export function isFullscreenSupported(): boolean {
  return getFullscreenApi().supported;
}

export function isFullscreenActive(): boolean {
  return getFullscreenApi().isActive();
}

/**
 * Take the whole screen, then ask for landscape. Must be called from a user
 * gesture (a tap or click handler); the browser refuses it otherwise. A
 * refusal is swallowed — the game stays playable in the page.
 */
export async function enterGameFullscreen(): Promise<void> {
  try {
    await getFullscreenApi().request();
  } catch {
    return;
  }
  await lockLandscapeOrientation();
}

export async function exitGameFullscreen(): Promise<void> {
  try {
    await getFullscreenApi().exit();
  } catch {
    // Already out of fullscreen
  }
}

/** Listen for fullscreen being entered or left; returns the unsubscribe. */
export function subscribeToFullscreenChanges(onChange: () => void): () => void {
  if (typeof document === "undefined") {
    return (): void => undefined;
  }
  const eventName = getFullscreenApi().changeEventName;
  document.addEventListener(eventName, onChange);
  return (): void => {
    document.removeEventListener(eventName, onChange);
  };
}

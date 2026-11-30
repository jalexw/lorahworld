// desktop-options.ts
//
// How the app was asked to start: its command line and environment, read
// once into one value. Everything a developer can override is refused in a
// packaged app, which only ever shows the export it was packaged with —
// except what only takes something away (`--no-updates`).

export interface DesktopOptions {
  /**
   * A directory holding a static export to show instead of the default one
   * (`LORAHWORLD_DESKTOP_WEB_DIR`). Development only.
   */
  webDirectory: string | null;
  /**
   * The URL of a running `bun run dev` client to show instead of an export
   * (`LORAHWORLD_DESKTOP_DEV_SERVER_URL`): hot reload, and insecure dev
   * auth. Development only.
   */
  devServerUrl: string | null;
  /** Whether the developer tools may be opened (`--devtools`). Development only. */
  devTools: boolean;
  /** `--fullscreen` / `--windowed`: how to open this once, whatever was remembered. */
  fullscreen: boolean | null;
  /**
   * Whether to look for new releases and install them (updates/). Off with
   * `--no-updates`: the smoke test, a copy managed some other way.
   */
  updates: boolean;
}

export interface DesktopOptionsInput {
  argv: readonly string[];
  env: Readonly<Record<string, string | undefined>>;
  /** Whether the app runs from a package (Electron's `app.isPackaged`). */
  isPackaged: boolean;
}

function parseDevServerUrl(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch (e: unknown) {
    throw new TypeError(`LORAHWORLD_DESKTOP_DEV_SERVER_URL is not a URL: '${value}'`, { cause: e });
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new TypeError(`LORAHWORLD_DESKTOP_DEV_SERVER_URL must be an http(s) URL: '${value}'`);
  }
  return url.origin;
}

export function parseDesktopOptions({ argv, env, isPackaged }: DesktopOptionsInput): DesktopOptions {
  let fullscreen: boolean | null = null;
  // The last one named wins
  for (const argument of argv) {
    if (argument === "--fullscreen") {
      fullscreen = true;
    } else if (argument === "--windowed") {
      fullscreen = false;
    }
  }
  const updates: boolean = !argv.includes("--no-updates");
  if (isPackaged) {
    return { webDirectory: null, devServerUrl: null, devTools: false, fullscreen, updates };
  }
  return {
    webDirectory: env.LORAHWORLD_DESKTOP_WEB_DIR || null,
    devServerUrl: parseDevServerUrl(env.LORAHWORLD_DESKTOP_DEV_SERVER_URL),
    devTools: argv.includes("--devtools"),
    fullscreen,
    updates,
  };
}

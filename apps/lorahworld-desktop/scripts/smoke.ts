// smoke.ts
//
// `bun run smoke`: starts the desktop app and checks that it comes up — the
// title screen of the client's static export, served under the export's own
// origin, with the app answering what the site's server would, and offline
// play on offer. It needs no network, no account and no game server, so CI
// runs it on every build. It starts the app with `--no-updates`.
//
//   bun run smoke                  the app from source (`bun run build` first)
//   bun run smoke --packaged       the unpacked app under release/
//   bun run smoke --app <path>     a packaged executable
//   ... --screenshot <file.png>    keep a picture of the title screen
//
// On Linux the app needs a display (`xvfb-run -a bun run smoke`), and
// LORAHWORLD_DESKTOP_SMOKE_NO_SANDBOX=1 where Chromium's sandbox cannot
// start (a container, a CI runner); as root it is turned off regardless.

import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import os from "node:os";
import path from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { findPackagedApp } from "./smoke/find-packaged-app";

const APP_ROOT: string = path.resolve(import.meta.dirname, "..");
const BOOT_TIMEOUT_MS = 120_000;

function argument(name: string): string | null {
  const index: number = process.argv.indexOf(name);
  return index === -1 ? null : (process.argv[index + 1] ?? null);
}

async function freePort(): Promise<number> {
  return await new Promise<number>((resolve, reject): void => {
    const server = createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", (): void => {
      const address = server.address();
      server.close((): void =>
        typeof address === "object" && address !== null
          ? resolve(address.port)
          : reject(new Error("No free port")),
      );
    });
  });
}

/** Connects to the app's DevTools endpoint once it is listening. */
async function connect(port: number): Promise<Browser> {
  const deadline: number = Date.now() + BOOT_TIMEOUT_MS;
  for (;;) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/json/version`)).ok) {
        return await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
      }
    } catch {
      // Not listening yet
    }
    if (Date.now() > deadline) {
      throw new Error(`The app did not start within ${BOOT_TIMEOUT_MS / 1000}s`);
    }
    await Bun.sleep(500);
  }
}

/** The game's window, once it shows a page. */
async function gamePage(browser: Browser): Promise<Page> {
  const deadline: number = Date.now() + BOOT_TIMEOUT_MS;
  for (;;) {
    const page: Page | undefined = browser
      .contexts()
      .flatMap((context) => context.pages())
      .find((candidate: Page): boolean => candidate.url().startsWith("http"));
    if (page !== undefined) {
      return page;
    }
    if (Date.now() > deadline) {
      throw new Error("The app opened no window");
    }
    await Bun.sleep(250);
  }
}

interface Check {
  name: string;
  run: (page: Page) => Promise<void>;
}

function expectEqual<T>(actual: T, expected: T, what: string): void {
  if (actual !== expected) {
    throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

const CHECKS: readonly Check[] = [
  {
    name: "the title screen is shown",
    run: async (page) => {
      await page.getByRole("navigation", { name: "Main menu" }).waitFor({ timeout: BOOT_TIMEOUT_MS });
      await page.getByRole("heading", { name: "Lorahworld" }).first().waitFor();
    },
  },
  {
    name: "the pages are served under the export's own origin",
    run: async (page) => {
      const origins = await page.evaluate(async () => ({
        page: location.origin,
        manifest: ((await (await fetch("/lorahworld-static-export.json")).json()) as { site_origin: string })
          .site_origin,
      }));
      expectEqual(origins.page, origins.manifest, "The page's origin");
    },
  },
  {
    name: "the app answers the auth session routes (signed out: 401)",
    run: async (page) => {
      const whoami = await page.evaluate(async () => {
        const response = await fetch("/auth/session/whoami");
        return { status: response.status, body: (await response.json()) as { error?: string } };
      });
      expectEqual(whoami.status, 401, "GET /auth/session/whoami");
      expectEqual(whoami.body.error, "unauthorized", "Its error");
    },
  },
  {
    name: "offline play is on offer: the game needs no account and no server",
    run: async (page) => {
      await page.locator('a[href="/play-offline"]').waitFor();
      const status = await page.evaluate(async () => (await fetch("/play-offline")).status);
      expectEqual(status, 200, "/play-offline");
    },
  },
  {
    name: "the game's pages are there, and the pruned ones are not",
    run: async (page) => {
      const statuses = await page.evaluate(async () => ({
        lobby: (await fetch("/game/lobby")).status,
        play: (await fetch("/game/play")).status,
        // The site's downloads page: in the app, a link there is the updater's
        downloads: (await fetch("/downloads")).status,
        missing: (await fetch("/no-such-page")).status,
      }));
      expectEqual(statuses.lobby, 200, "/game/lobby");
      expectEqual(statuses.play, 200, "/game/play");
      expectEqual(statuses.downloads, 404, "/downloads");
      expectEqual(statuses.missing, 404, "/no-such-page");
    },
  },
  {
    name: "pages carry the content security policy",
    run: async (page) => {
      const policy = await page.evaluate(
        async () => (await fetch("/")).headers.get("content-security-policy") ?? "",
      );
      expectEqual(policy.startsWith("default-src 'self'"), true, "The policy starts with default-src 'self'");
    },
  },
  {
    name: "the page has no access to Node",
    run: async (page) => {
      // Asked in the page's own world, not Playwright's
      const session = await page.context().newCDPSession(page);
      const { result } = await session.send("Runtime.evaluate", {
        expression: "[typeof require, typeof process, typeof module].join()",
        returnByValue: true,
      });
      expectEqual(result.value, "undefined,undefined,undefined", "typeof require, process, module");
    },
  },
];

const executable: string | null =
  argument("--app") ??
  (process.argv.includes("--packaged") ? findPackagedApp(path.join(APP_ROOT, "release")) : null);
const screenshot: string | null = argument("--screenshot");
const port: number = await freePort();
const profile: string = await mkdtemp(path.join(os.tmpdir(), "lorahworld-desktop-smoke-"));
const noSandbox: boolean =
  process.platform === "linux" &&
  (process.env.LORAHWORLD_DESKTOP_SMOKE_NO_SANDBOX === "1" || process.getuid?.() === 0);
// Outside Electron, the `electron` package is the path of its binary
// (downloading it first, if this is its first use)
const electronBinary = (): string => createRequire(import.meta.url)("electron") as string;
const command: string[] = [
  ...(executable !== null ? [executable] : [electronBinary(), "."]),
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  "--windowed",
  // Never an update in a check: it would download a release, and install it
  // over the app on quit
  "--no-updates",
  ...(noSandbox ? ["--no-sandbox"] : []),
];

console.log(`[smoke] $ ${command.join(" ")}`);
const app = Bun.spawn(command, { cwd: APP_ROOT, stdio: ["ignore", "inherit", "inherit"] });
let failures = 0;
try {
  const browser: Browser = await connect(port);
  const page: Page = await gamePage(browser);
  const pageErrors: string[] = [];
  page.on("pageerror", (e: Error): number => pageErrors.push(e.message));
  for (const check of CHECKS) {
    try {
      await check.run(page);
      console.log(`[smoke] ok    ${check.name}`);
    } catch (e: unknown) {
      failures += 1;
      console.error(`[smoke] FAIL  ${check.name}\n          ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (pageErrors.length > 0) {
    failures += 1;
    console.error(`[smoke] FAIL  no errors in the page\n          ${pageErrors.join("\n          ")}`);
  }
  if (screenshot !== null) {
    await page.screenshot({ path: screenshot });
    console.log(`[smoke] Screenshot: ${screenshot}`);
  }
  await browser.close();
} catch (e: unknown) {
  failures += 1;
  console.error(`[smoke] FAIL  ${e instanceof Error ? e.message : String(e)}`);
} finally {
  app.kill();
  const exited: boolean = await Promise.race([
    app.exited.then((): boolean => true),
    Bun.sleep(10_000).then((): boolean => false),
  ]);
  if (!exited) {
    app.kill("SIGKILL");
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }).catch(
    (): void => {},
  );
}

console.log(failures === 0 ? "[smoke] The app starts." : `[smoke] ${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);

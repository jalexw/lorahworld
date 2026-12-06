// sprint-profile.ts
//
// Sprinting through the world in a real browser, profiled: drives headless
// Chromium (Playwright) against a locally running Lorahworld stack in
// insecure dev mode (see "Local dev without the auth server" in the repo
// CLAUDE.md), joins, waits for the terrain to stream in and the shader
// warm-up to finish, then holds Shift+W — hopping and turning when stopped
// — and reads the client's frame profiler report (see the client's
// client-performance skill): frame times, dropped frames, and the CPU
// spans behind them (socket handlers and the React commits they cause,
// terrain region merges, the world collision, block instance writes...).
//
// Headless Chromium draws with SwiftShader, so frame times say nothing
// about real hardware; compare the CPU spans between runs (and between a
// sprint and a walk: SPRINT_PROFILE_MODE=walk) on the same machine.
//
// Environment:
//   LORAHWORLD_CLIENT_URL       (default http://localhost:4268)
//   LORAHWORLD_GAME_SERVER_URL  (default http://localhost:4269)
//   SPRINT_PROFILE_UID          (default fixed uuid; an admin uid can clear mobs)
//   SPRINT_PROFILE_CHARACTER    (default "Sprint Profiler"; names are unique per
//                                server, so give each uid its own)
//   SPRINT_PROFILE_RENDER_DISTANCE (default 5)
//   SPRINT_PROFILE_SECONDS      (default 30)
//   SPRINT_PROFILE_MODE         sprint (default) | walk
//   SPRINT_PROFILE_VIEWPORT     (default 1024x576: wide enough for the minimap,
//                                which only mounts at 1024 px and up)
//   SPRINT_PROFILE_OUT          (default ./sprint-profile.json)
//   PW_CHROMIUM_EXECUTABLE      (optional chromium binary override)

import { chromium, type Page } from "playwright";

const CLIENT_URL: string = process.env.LORAHWORLD_CLIENT_URL ?? "http://localhost:4268";
const GAME_SERVER_URL: string = process.env.LORAHWORLD_GAME_SERVER_URL ?? "http://localhost:4269";
const UID: string = process.env.SPRINT_PROFILE_UID ?? "5c23e75b-0f21-4d0e-9c1a-8f4a2d6b7e90";
const CHARACTER_NAME: string = process.env.SPRINT_PROFILE_CHARACTER ?? "Sprint Profiler";
const RENDER_DISTANCE = Number(process.env.SPRINT_PROFILE_RENDER_DISTANCE ?? 5);
const SECONDS = Number(process.env.SPRINT_PROFILE_SECONDS ?? 30);
const MODE: "sprint" | "walk" = process.env.SPRINT_PROFILE_MODE === "walk" ? "walk" : "sprint";
const OUT: string = process.env.SPRINT_PROFILE_OUT ?? "./sprint-profile.json";
const [VIEWPORT_WIDTH, VIEWPORT_HEIGHT] = (process.env.SPRINT_PROFILE_VIEWPORT ?? "1024x576")
  .split("x")
  .map(Number) as [number, number];
const TIMEOUT_MS = 240_000 as const satisfies number;

interface ISpanStat {
  label: string;
  ms: number;
  count: number;
  max_ms: number;
}

/** The parts of the client's debug handle this script uses. */
interface IDebugHandle {
  uid: string;
  getPlayerPositions: () => Record<string, [number, number, number]>;
  setCameraOrientation: (yaw: number, pitch?: number) => void;
  setMobSpawning: (setting: "no-mobs") => Promise<unknown>;
  getTerrainStreaming: () => { missing_chunks: number } | null;
  getPerformanceReport: () => {
    recorded_ms: number;
    frames: Record<string, number>;
    long_frames_total: number;
    span_totals: ISpanStat[];
    event_totals: { label: string; count: number }[];
  };
  resetPerformanceStats: () => void;
}

/** The page's window with the debug handle (cast inside each evaluate: capture.ts declares its own view of it). */
type TDebugWindow = Window & { __lorahworldDebug?: IDebugHandle };

function log(message: string): void {
  console.log(`[sprint-profile] ${message}`);
}

function seed(key: string, state: unknown, version: number): [string, string] {
  return [key, JSON.stringify({ state, version })];
}

async function join(page: Page): Promise<void> {
  await page.goto(`${CLIENT_URL}/game/characters`, { waitUntil: "domcontentloaded" });
  const nameInput = page.locator("#new-character-name");
  await nameInput.waitFor({ state: "visible" });
  // An earlier run's character arrives over the socket around now
  await page.waitForTimeout(4_000);
  const existing = page.getByRole("button", { name: CHARACTER_NAME, exact: true });
  if ((await existing.count()) > 0) {
    await existing.first().click();
  } else {
    await nameInput.fill(CHARACTER_NAME);
    await page.getByRole("button", { name: "Create", exact: true }).click();
  }
  await page.getByRole("button", { name: CHARACTER_NAME, exact: true, pressed: true }).waitFor();
  await page.goto(`${CLIENT_URL}/game/play`, { waitUntil: "domcontentloaded" });
  await page.locator("canvas").first().waitFor({ state: "visible" });
  // The loading screen stays over the canvas until the world is drawn
  await page.getByRole("progressbar", { name: "Loading progress" }).waitFor({ state: "detached" });
}

/** Wait for the view to stream in and the shader warm-up to stop compiling. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    // Refused unless the uid is an admin; mobs are only noise here
    await (window as TDebugWindow).__lorahworldDebug?.setMobSpawning("no-mobs").catch(() => undefined);
  });
  await page.waitForFunction(() => (window as TDebugWindow).__lorahworldDebug?.getTerrainStreaming()?.missing_chunks === 0, undefined, {
    timeout: TIMEOUT_MS,
    polling: 1_000,
  });
  let compiles = -1;
  for (let waited = 0; waited < TIMEOUT_MS; waited += 3_000) {
    const now: number = await page.evaluate(
      () =>
        (window as TDebugWindow).__lorahworldDebug
          ?.getPerformanceReport()
          .span_totals.filter((span: ISpanStat) => span.label.startsWith("shaders."))
          .reduce((sum: number, span: ISpanStat) => sum + span.count, 0) ?? 0,
    );
    if (now === compiles) {
      return;
    }
    compiles = now;
    await page.waitForTimeout(3_000);
  }
}

async function run(page: Page): Promise<void> {
  const position = (): Promise<[number, number, number]> =>
    page.evaluate(() => {
      const debug = (window as TDebugWindow).__lorahworldDebug!;
      return debug.getPlayerPositions()[debug.uid]!;
    });
  let yaw = -Math.PI / 2;
  await page.evaluate((y) => (window as TDebugWindow).__lorahworldDebug!.setCameraOrientation(y, 0), yaw);
  await page.evaluate(() => (window as TDebugWindow).__lorahworldDebug!.resetPerformanceStats());
  if (MODE === "sprint") {
    await page.keyboard.down("ShiftLeft");
  }
  await page.keyboard.down("KeyW");
  const start = await position();
  let last = start;
  let walked = 0;
  for (let second = 0; second < SECONDS; second++) {
    await page.waitForTimeout(1_000);
    const now = await position();
    const step: number = Math.hypot(now[0] - last[0], now[2] - last[2]);
    walked += step;
    if (step < 2) {
      // Stopped by something: hop, and turn a little
      yaw += Math.PI / 3;
      await page.evaluate((y) => (window as TDebugWindow).__lorahworldDebug!.setCameraOrientation(y, 0), yaw);
      await page.keyboard.press("Space");
    }
    last = now;
  }
  await page.keyboard.up("KeyW");
  await page.keyboard.up("ShiftLeft");
  const report = await page.evaluate(() => (window as TDebugWindow).__lorahworldDebug!.getPerformanceReport());
  await Bun.write(OUT, JSON.stringify({ mode: MODE, render_distance: RENDER_DISTANCE, walked, report }, null, 2));
  log(`${MODE} for ${SECONDS}s at render distance ${RENDER_DISTANCE}: ${walked.toFixed(0)} m walked`);
  log(`frames: ${JSON.stringify(report.frames)}; ${report.long_frames_total} dropped`);
  log("heaviest work (total / count / max ms):");
  for (const span of report.span_totals.slice(0, 20)) {
    log(`  ${span.label.padEnd(36)} ${span.ms.toFixed(0).padStart(7)} / ${String(span.count).padStart(5)} / ${span.max_ms.toFixed(1)}`);
  }
  log(`full report written to ${OUT}`);
}

const browser = await chromium.launch({
  ...(process.env.PW_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PW_CHROMIUM_EXECUTABLE } : {}),
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox", "--disable-dev-shm-usage"],
});
try {
  // Small for a desktop: software rendering is the bottleneck headless
  const context = await browser.newContext({
    viewport: { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT },
    reducedMotion: "reduce",
  });
  context.setDefaultTimeout(TIMEOUT_MS);
  await context.addInitScript(
    (entries: [string, string][]) => {
      for (const [key, value] of entries) window.localStorage.setItem(key, value);
    },
    [
      seed("server-connection-settings", { settings: { game_server_url: GAME_SERVER_URL, game_server_password: "", uid: UID } }, 0),
      seed("render-distance", { renderDistance: RENDER_DISTANCE }, 1),
      // A fixed resolution: at a software renderer's few frames a second,
      // Auto would change the pixel count under the run. No bloom: its
      // passes are CPU time on a software renderer, and not what is profiled
      seed("graphics-settings", { resolutionScale: "100", bloom: false }, 1),
    ],
  );
  const page = await context.newPage();
  page.on("pageerror", (error) => console.error(`[pageerror] ${String(error).slice(0, 300)}`));
  log(`joining ${CLIENT_URL} (game server ${GAME_SERVER_URL})...`);
  await join(page);
  log("in the world; waiting for terrain and shaders...");
  await settle(page);
  // Mouse look, so the keys move the character the way a player's do
  await page.mouse.click(VIEWPORT_WIDTH / 2, VIEWPORT_HEIGHT / 2);
  await page.waitForTimeout(1_000);
  await run(page);
} finally {
  await browser.close();
}

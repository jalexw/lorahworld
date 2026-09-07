// capture.ts
//
// Drives a headless Chromium (Playwright) against a locally running
// Lorahworld stack and captures screenshots of the game lobby, the spawn
// area, the overworld sky in each weather condition, a two-player
// multiplayer shot, and the character editor. The stack must be running in
// insecure dev mode (DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true on both client
// and server) so the bot can self-declare player uids without an auth
// server — see "Local dev without the auth server" in the repo CLAUDE.md —
// and the bot's player uid must be listed in the server's ADMIN_UIDS so it
// may switch the world's weather with the admin setWeather command.
//
// Environment:
//   LORAHWORLD_CLIENT_URL       (default http://localhost:4268)
//   LORAHWORLD_GAME_SERVER_URL  (default http://localhost:4269)
//   SCREENSHOTS_OUT_DIR         (default ./screenshots)
//   SCREENSHOT_PLAYER_UID       (default fixed uuid; any uuid works)
//   SCREENSHOT_SECOND_PLAYER_UID    (default fixed uuid; the second player
//                                    for the multiplayer shot)
//   SCREENSHOT_SECOND_CHARACTER_NAME (default "Screenshot Bot Two")
//   PW_CHROMIUM_EXECUTABLE      (optional chromium binary override; when
//                                unset, Playwright's own managed browser is
//                                used — run `bunx playwright install chromium`)

import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import {
  chromium,
  type Browser,
  type BrowserContext,
  type Page,
} from "playwright";
import { SCREENS } from "./screens";

const CLIENT_URL: string =
  process.env.LORAHWORLD_CLIENT_URL ?? "http://localhost:4268";
const GAME_SERVER_URL: string =
  process.env.LORAHWORLD_GAME_SERVER_URL ?? "http://localhost:4269";
const OUT_DIR: string = process.env.SCREENSHOTS_OUT_DIR ?? "./screenshots";
const PLAYER_UID: string =
  process.env.SCREENSHOT_PLAYER_UID ?? "5c23e75b-0f21-4d0e-9c1a-8f4a2d6b7e90";
const CHARACTER_NAME: string =
  process.env.SCREENSHOT_CHARACTER_NAME ?? "Screenshot Bot";
// The second player for the multiplayer shot: its own uid (a different
// player as far as the server is concerned) and its own globally-unique
// character name.
const SECOND_PLAYER_UID: string =
  process.env.SCREENSHOT_SECOND_PLAYER_UID ??
  "9f8a1c64-7d2e-4b5a-8c3f-2e6b9d0a4f11";
const SECOND_CHARACTER_NAME: string =
  process.env.SCREENSHOT_SECOND_CHARACTER_NAME ?? "Screenshot Bot Two";

/**
 * The scripting surface the client exposes on `window.__lorahworldDebug` in
 * insecure-dev/debug builds (see the client's useExposeGameDebugHandle) —
 * used to aim player one's camera at player two for the multiplayer shot.
 */
interface LorahworldGameDebugHandle {
  uid: string;
  getPlayerPositions: () => Record<string, [number, number, number]>;
  setCameraOrientation: (yaw: number, pitch?: number) => void;
  getWorldWeather: () => {
    world: string;
    atmosphere: string;
    weather: WeatherCondition;
  } | null;
  setWeather: (
    weather: WeatherCondition,
    world?: string,
  ) => Promise<SetWeatherAck>;
}

/** The weather conditions the overworld atmosphere can be in (see @lorahworld/common/Atmosphere). */
type WeatherCondition = "clear" | "cloudy" | "rain";

/** The server's acknowledgement of a setWeather command, as far as the bot reads it. */
type SetWeatherAck =
  | { ok: true; weather: WeatherCondition; worlds: string[] }
  | { ok: false; reason: string };

/** The weather conditions captured, in shooting order (the last one is left in place). */
const WEATHER_SHOTS = [
  { weather: "clear", id: "weather-clear" },
  { weather: "cloudy", id: "weather-cloudy" },
  { weather: "rain", id: "weather-rain" },
] as const satisfies readonly { weather: WeatherCondition; id: string }[];

declare global {
  interface Window {
    __lorahworldDebug?: LorahworldGameDebugHandle;
  }
}

const READY_TIMEOUT_MS = 240_000;
const PAGE_TIMEOUT_MS = 120_000;
const VIEWPORT = { width: 1440, height: 810 } as const;
/** Extra settle time on 3D scenes: terrain streaming, HDR/env loading, fonts. */
const SCENE_SETTLE_MS = 10_000;
const UI_SETTLE_MS = 4_000;
/**
 * How long a weather change takes to fully show once the client knows about
 * it: the sky, light and rain ease toward the new condition over a couple of
 * seconds.
 */
const WEATHER_SETTLE_MS = 6_000;
/**
 * How long to wait for a requested weather change to reach the client. The
 * server switches on its next tick, but the page's main thread — which both
 * the socket acknowledgement and the timeSync carrying the new weather have
 * to get through — is starved for seconds at a time by software-rendered
 * WebGL on a GPU-less runner, so this is a ceiling, not an expectation.
 */
const WEATHER_CHANGE_TIMEOUT_MS = 90_000;

function log(message: string): void {
  console.log(`[capture] ${message}`);
}

/** Poll a URL until it answers with any HTTP response (readiness gate). */
async function waitForHttp(name: string, url: string): Promise<void> {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  let lastError: unknown = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { redirect: "manual" });
      log(`${name} is up (${url} -> HTTP ${res.status})`);
      return;
    } catch (e: unknown) {
      lastError = e;
      await Bun.sleep(2_000);
    }
  }
  throw new Error(
    `Timed out after ${READY_TIMEOUT_MS}ms waiting for ${name} at ${url}: ${String(lastError)}`,
  );
}

/**
 * Hide dev-mode chrome that would pollute screenshots (the Next.js dev-tools
 * indicator renders into a <nextjs-portal> custom element).
 */
async function hideDevOverlays(page: Page): Promise<void> {
  await page
    .addStyleTag({ content: "nextjs-portal { display: none !important; }" })
    .catch((): void => {
      // Non-fatal: the overlay just stays visible in the shot.
    });
}

async function screenshot(page: Page, id: string): Promise<void> {
  await hideDevOverlays(page);
  const path = join(OUT_DIR, `${id}.png`);
  await page.screenshot({ path });
  log(`captured ${path}`);
}

/**
 * Seed the client's persisted connection-settings store, exactly as the
 * /connect form would have written it, so /game/* routes can be visited
 * directly without driving the form UI.
 */
function connectionSettingsSeed(playerUid: string): string {
  return JSON.stringify({
    state: {
      settings: {
        game_server_url: GAME_SERVER_URL,
        game_server_password: "",
        uid: playerUid,
      },
    },
    version: 0,
  });
}

/** A browser context whose localStorage is pre-seeded for the given player. */
async function newPlayerContext(
  browser: Browser,
  playerUid: string,
): Promise<BrowserContext> {
  const context = await browser.newContext({ viewport: VIEWPORT });
  await context.addInitScript(
    ([key, value]: readonly [string, string]): void => {
      window.localStorage.setItem(key, value);
    },
    ["server-connection-settings", connectionSettingsSeed(playerUid)] as const,
  );
  return context;
}

/**
 * Surface page-side problems in the CI log; a crashed page otherwise fails
 * much later with an opaque timeout.
 */
function wirePageLogging(page: Page, label: string): void {
  page.on("pageerror", (err): void => {
    console.error(`[${label}][pageerror] ${String(err).slice(0, 500)}`);
  });
  page.on("console", (msg): void => {
    if (msg.type() === "error") {
      console.error(`[${label}][console.error] ${msg.text().slice(0, 500)}`);
    }
  });
  // The game socket is a WebSocket to the game server: log it opening and
  // closing so a dropped connection (e.g. the server's ping timeout firing
  // while software-rendered WebGL stalls the page) is visible in the CI log
  // instead of surfacing much later as an opaque wait timeout.
  page.on("websocket", (ws): void => {
    log(`[${label}] websocket opened: ${ws.url()}`);
    ws.on("close", (): void => {
      log(`[${label}] websocket closed: ${ws.url()}`);
    });
  });
}

/**
 * Visit the lobby and make sure this session has a selected character: pick
 * it from "Your characters" when it already exists (a persistent database
 * across runs), otherwise create it. Creation auto-selects, and the selection
 * persists to localStorage so /game/play can be visited directly.
 */
async function selectOrCreateCharacter(
  page: Page,
  characterName: string,
): Promise<void> {
  log("navigating to the game lobby...");
  await page.goto(`${CLIENT_URL}/game/lobby`, {
    waitUntil: "domcontentloaded",
    timeout: PAGE_TIMEOUT_MS,
  });
  // The lobby renders once the server announces its config over the socket;
  // the create-character form renders once the character list resolves.
  const createNameInput = page.locator("#new-character-name");
  await createNameInput.waitFor({ state: "visible", timeout: PAGE_TIMEOUT_MS });
  // The character from an earlier run (persistent database) arrives over the
  // socket around the same time the form renders; settle before looking for
  // it, or a too-early count races into a duplicate create that the server
  // rejects (character names are globally unique).
  await page.waitForTimeout(UI_SETTLE_MS);

  const existingCharacter = page.getByRole("button", {
    name: characterName,
    exact: true,
  });
  if ((await existingCharacter.count()) > 0) {
    log(`selecting existing character '${characterName}'...`);
    await existingCharacter.first().click();
  } else {
    log(`creating character '${characterName}'...`);
    await createNameInput.fill(characterName);
    await page.getByRole("button", { name: "Create" }).click();
  }

  // Selecting (or creating, which auto-selects) enables the join button.
  await page
    .getByRole("link", { name: `Join game as ${characterName}` })
    .waitFor({ state: "visible", timeout: PAGE_TIMEOUT_MS });
}

async function captureGameLobby(page: Page): Promise<void> {
  await selectOrCreateCharacter(page, CHARACTER_NAME);
  await page.waitForTimeout(UI_SETTLE_MS);
  await screenshot(page, "game-lobby");
}

async function captureCharacterEditor(page: Page): Promise<void> {
  log("navigating to the character editor...");
  await page.goto(`${CLIENT_URL}/game/character-editor`, {
    waitUntil: "domcontentloaded",
    timeout: PAGE_TIMEOUT_MS,
  });
  // The 3D preview canvas appears once the character model + animations load.
  await page
    .locator("canvas")
    .first()
    .waitFor({ state: "visible", timeout: PAGE_TIMEOUT_MS });
  await page.waitForTimeout(SCENE_SETTLE_MS);
  await screenshot(page, "character-editor");
}

/**
 * Switch the world's weather through the client's debug handle, which runs
 * the admin setWeather command over the page's own socket, then wait until
 * the client reports the world in that weather (its timeSync mirror) — the
 * only signal that the change has reached the scene being screenshotted.
 *
 * The acknowledgement is read for its refusal (the bot's uid is not an
 * admin, the world is not loaded), which fails the capture loudly so CI
 * never posts a shot of the wrong weather. Its *timing* is not trusted: the
 * ack callback runs on the page's main thread, which the software-rendered
 * game loop starves on CI, so it can arrive long after the server switched;
 * a timed-out ack is only logged and the observed weather decides.
 */
async function setWorldWeather(
  page: Page,
  weather: WeatherCondition,
): Promise<void> {
  const before = await page.evaluate(
    () => window.__lorahworldDebug?.getWorldWeather() ?? null,
  );
  if (before?.weather === weather) {
    log(`weather is already ${weather}`);
    return;
  }
  log(`setting the weather to ${weather}...`);
  const outcome: { kind: "ack"; ack: SetWeatherAck } | { kind: "timeout"; message: string } =
    await page.evaluate(
      async (
        condition: WeatherCondition,
      ): Promise<
        { kind: "ack"; ack: SetWeatherAck } | { kind: "timeout"; message: string }
      > => {
        const debugHandle = window.__lorahworldDebug;
        if (!debugHandle) {
          throw new Error("window.__lorahworldDebug is not exposed!");
        }
        try {
          return { kind: "ack", ack: await debugHandle.setWeather(condition) };
        } catch (e: unknown) {
          return { kind: "timeout", message: e instanceof Error ? e.message : String(e) };
        }
      },
      weather,
    );
  if (outcome.kind === "ack") {
    if (!outcome.ack.ok) {
      throw new Error(
        `The server refused to set the weather to ${weather}: ${outcome.ack.reason} ` +
          "(is the bot's player uid listed in the game server's ADMIN_UIDS?)",
      );
    }
    log(`server set the weather to ${outcome.ack.weather} in ${outcome.ack.worlds.join(", ")}`);
  } else {
    log(`no acknowledgement in time (${outcome.message}); waiting on the observed weather`);
  }

  await page.waitForFunction(
    (condition: WeatherCondition): boolean =>
      window.__lorahworldDebug?.getWorldWeather()?.weather === condition,
    weather,
    { timeout: WEATHER_CHANGE_TIMEOUT_MS, polling: 500 },
  );
  log(`client sees the weather as ${weather}`);
}

/**
 * The overworld sky in each weather condition, from the first-person view
 * captureSpawnArea leaves the page in (level at the horizon, so the sky
 * fills the top of the frame). Each shot waits for the client to see the
 * new condition and then for it to ease the sky, light and rain over.
 *
 * Ends by clearing the sky again and swapping back to third person: rain
 * and the horizon-level first-person view are the heaviest things the
 * software-rendered page draws, and the multiplayer capture that follows
 * needs player one responsive (a page stalled for longer than the game
 * socket's ping timeout gets dropped by the server), so it is handed the
 * same clear-sky third-person world the spawn shot was taken in.
 */
async function captureWeather(page: Page): Promise<void> {
  for (const shot of WEATHER_SHOTS) {
    await setWorldWeather(page, shot.weather);
    await page.waitForTimeout(WEATHER_SETTLE_MS);
    await screenshot(page, shot.id);
  }

  await setWorldWeather(page, "clear");
  await page.waitForTimeout(WEATHER_SETTLE_MS);
  log("swapping back to the third-person view...");
  await page.keyboard.press("KeyV");
  await page.waitForTimeout(UI_SETTLE_MS);
}

async function captureSpawnArea(page: Page): Promise<void> {
  log("navigating to the game (spawn area)...");
  await page.goto(`${CLIENT_URL}/game/play`, {
    waitUntil: "domcontentloaded",
    timeout: PAGE_TIMEOUT_MS,
  });
  // The game canvas only mounts once every loading gate (connection, join,
  // spawn, terrain, ...) reports ready, so waiting for it waits for the world.
  await page
    .locator("canvas")
    .first()
    .waitFor({ state: "visible", timeout: PAGE_TIMEOUT_MS });
  await page.waitForTimeout(SCENE_SETTLE_MS);

  // Click the canvas to engage pointer lock, which hides the "Click to look
  // around" HUD hint before the shots. Best-effort: both views render fine
  // without the lock, so the capture carries on either way.
  await page.mouse.click(VIEWPORT.width / 2, VIEWPORT.height / 2);
  await page.waitForTimeout(1_000);
  const pointerLocked: boolean = await page.evaluate(
    (): boolean => document.pointerLockElement !== null,
  );
  log(`pointer lock ${pointerLocked ? "engaged" : "unavailable"}`);

  // Weather rolls on its own on the server (clear → cloudy → rain spells a
  // few minutes long), so pin it to clear before the spawn shots to keep
  // them comparable between runs.
  await setWorldWeather(page, "clear");
  await page.waitForTimeout(WEATHER_SETTLE_MS);

  // Default view: behind-the-back third person.
  await screenshot(page, "spawn-area-third-person");

  // Swap to first person (V key), which starts level at the horizon.
  log("swapping to the first-person view...");
  await page.keyboard.press("KeyV");
  await page.waitForTimeout(UI_SETTLE_MS);
  await screenshot(page, "spawn-area-first-person");
}

/**
 * Join a second player into the same world from its own browser context and
 * capture player one's view of them: the remote character (rendered by the
 * client's MultiPlayerRenderer) with its overhead health bar.
 *
 * Player one is already in the world (captureSpawnArea and captureWeather ran
 * first; the latter leaves the sky clear and the view back in third person). Spawn locations are randomized around the spawn
 * plaza, so the relative bearing between the two players is unknown — the
 * capture reads both positions through the client's debug handle
 * (window.__lorahworldDebug, exposed in insecure-dev builds) and aims player
 * one's camera straight at player two.
 */
async function captureMultiplayer(
  browser: Browser,
  playerOnePage: Page,
): Promise<void> {
  log("starting the second player's session for the multiplayer shot...");
  const secondPlayerContext = await newPlayerContext(browser, SECOND_PLAYER_UID);
  try {
    const secondPlayerPage = await secondPlayerContext.newPage();
    wirePageLogging(secondPlayerPage, "capture:player-two");

    await selectOrCreateCharacter(secondPlayerPage, SECOND_CHARACTER_NAME);
    log(`second player joining the game as '${SECOND_CHARACTER_NAME}'...`);
    await secondPlayerPage.goto(`${CLIENT_URL}/game/play`, {
      waitUntil: "domcontentloaded",
      timeout: PAGE_TIMEOUT_MS,
    });
    await secondPlayerPage
      .locator("canvas")
      .first()
      .waitFor({ state: "visible", timeout: PAGE_TIMEOUT_MS });

    // Player one learns about player two through the server's movement
    // broadcasts; wait until both positions are known to player one's client.
    log("waiting for player one to see player two's position...");
    try {
      await playerOnePage.waitForFunction(
        ([selfUid, otherUid]: readonly [string, string]): boolean => {
          const debugHandle = window.__lorahworldDebug;
          if (!debugHandle) return false;
          const positions = debugHandle.getPlayerPositions();
          return Boolean(positions[selfUid] && positions[otherUid]);
        },
        [PLAYER_UID, SECOND_PLAYER_UID] as const,
        { timeout: PAGE_TIMEOUT_MS },
      );
    } catch (e: unknown) {
      // Say what player one could actually see before failing: whether the
      // game is even mounted (the debug handle vanishes while the client is
      // reconnecting) and which players it knows about.
      const seen = await playerOnePage
        .evaluate((): { mounted: boolean; players: string[] } => {
          const debugHandle = window.__lorahworldDebug;
          return {
            mounted: Boolean(debugHandle),
            players: debugHandle ? Object.keys(debugHandle.getPlayerPositions()) : [],
          };
        })
        .catch((): { mounted: boolean; players: string[] } => ({ mounted: false, players: [] }));
      console.error(
        `[capture] player one never saw player two: game ${seen.mounted ? "mounted" : "NOT mounted"}, known players: ${seen.players.join(", ") || "none"}`,
      );
      throw e;
    }

    // The view is already third person (captureWeather restored it), so the
    // shot shows both characters: player one from behind, player two down
    // the aim ray with their health bar.

    log("aiming player one's camera at player two...");
    await playerOnePage.evaluate(
      ([selfUid, otherUid]: readonly [string, string]): void => {
        const debugHandle = window.__lorahworldDebug;
        if (!debugHandle) {
          throw new Error("window.__lorahworldDebug is not exposed!");
        }
        const positions = debugHandle.getPlayerPositions();
        const self = positions[selfUid];
        const other = positions[otherUid];
        if (!self || !other) {
          throw new Error("Player positions disappeared before aiming!");
        }
        // The third-person camera hangs behind and well above player one,
        // looking down over their head toward the crosshair — so aiming
        // dead-on frames player two by the crosshair with player one low in
        // the foreground, both in frame.
        // Yaw convention: 0 faces +z, forward = (sin yaw, 0, cos yaw).
        const yaw: number = Math.atan2(
          other[0] - self[0],
          other[2] - self[2],
        );
        debugHandle.setCameraOrientation(yaw, 0);
      },
      [PLAYER_UID, SECOND_PLAYER_UID] as const,
    );

    // Let player two's model fade in and both scenes settle before shooting.
    await playerOnePage.waitForTimeout(UI_SETTLE_MS);
    await screenshot(playerOnePage, "multiplayer-two-players");
  } finally {
    await secondPlayerContext.close();
  }
}

async function main(): Promise<void> {
  log(`client: ${CLIENT_URL}`);
  log(`game server: ${GAME_SERVER_URL}`);
  log(`player uid: ${PLAYER_UID}`);

  await mkdir(OUT_DIR, { recursive: true });
  await waitForHttp("game server", GAME_SERVER_URL);
  await waitForHttp("client", `${CLIENT_URL}/connect`);

  const executablePath: string | undefined =
    process.env.PW_CHROMIUM_EXECUTABLE || undefined;
  const browser: Browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: [
      // Software WebGL: CI runners have no GPU.
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--no-sandbox",
      "--disable-dev-shm-usage",
    ],
  });

  try {
    const context = await newPlayerContext(browser, PLAYER_UID);
    const page = await context.newPage();
    wirePageLogging(page, "capture");

    await captureGameLobby(page);
    await captureCharacterEditor(page);
    await captureSpawnArea(page);
    await captureWeather(page);
    await captureMultiplayer(browser, page);
  } finally {
    await browser.close();
  }

  // Fail loudly if anything is missing so CI never posts a partial comment.
  for (const screen of SCREENS) {
    const path = join(OUT_DIR, `${screen.id}.png`);
    if (!(await Bun.file(path).exists())) {
      throw new Error(`Missing expected screenshot: ${path}`);
    }
  }
  log(`done — ${SCREENS.length} screenshots in ${OUT_DIR}`);
}

await main();

// capture.ts
//
// Drives a headless Chromium (Playwright) against a locally running
// Lorahworld stack and captures screenshots of the first-join welcome, the game lobby, the spawn
// area, the overworld sky in each weather condition, the night sky's stars
// and the sun, a two-player multiplayer shot, the touch controls on a
// phone-sized screen, and the character editor. The
// stack must be running in
// insecure dev mode (DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true on both client
// and server) so the bot can self-declare player uids without an auth
// server — see "Local dev without the auth server" in the repo CLAUDE.md —
// and the bot's player uid must be listed in the server's ADMIN_UIDS so it
// may run the admin setWeather, setTime and setMobSpawning commands: before any
// in-world shot the bot pins the weather to clear and switches the world's
// mob spawning to no-mobs, which stops every mob spawning — animals too, a
// peaceful world still has deer — and clears any already roaming, so a slime
// or a deer wandering into frame (or a slime biting player one mid-capture)
// cannot make the screenshots differ between runs.
//
// Environment:
//   LORAHWORLD_CLIENT_URL       (default http://localhost:4268)
//   LORAHWORLD_GAME_SERVER_URL  (default http://localhost:4269)
//   SCREENSHOTS_OUT_DIR         (default ./screenshots)
//   SCREENSHOT_RENDER_DISTANCE  (default 10 chunks; seeded into the client's
//                                persisted render distance setting so the
//                                in-world shots show more terrain than the
//                                default of 5 — the server clamps it to its
//                                client_max_render_distance)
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
 * The render distance (in chunks) both players stream and keep loaded —
 * the game menu's slider, which the client persists under the
 * "render-distance" localStorage key. Twice the client's default so the
 * in-world shots show a real horizon; the client further clamps the value
 * to the connected server's `client_max_render_distance`.
 */
const DEFAULT_RENDER_DISTANCE = 10 as const satisfies number;
const RENDER_DISTANCE: number = parseRenderDistance(
  process.env.SCREENSHOT_RENDER_DISTANCE,
);

function parseRenderDistance(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") {
    return DEFAULT_RENDER_DISTANCE;
  }
  const parsed: number = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(
      `SCREENSHOT_RENDER_DISTANCE must be a positive integer number of chunks (received '${raw}')`,
    );
  }
  return parsed;
}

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
  setTime: (daylight_cycle: number, world?: string) => Promise<SetTimeAck>;
  getMobPositions: () => Record<string, [number, number, number]>;
  setMobSpawning: (
    mob_spawning: MobSpawningSetting,
    world?: string,
  ) => Promise<SetMobSpawningAck>;
  getTerrainStreaming: () => TerrainStreamingSnapshot | null;
  /** Hold the arrival into the world at `seconds` in (null lets it end). */
  pinWorldArrival: (seconds: number | null) => void;
}

/** The per-world mob spawning settings (see @lorahworld/common/WorldDefinition). */
type MobSpawningSetting = "standard" | "peaceful" | "no-mobs";

/** The server's acknowledgement of a setMobSpawning command, as far as the bot reads it. */
type SetMobSpawningAck =
  | {
      ok: true;
      mob_spawning: MobSpawningSetting;
      worlds: string[];
      live_worlds: string[];
    }
  | { ok: false; reason: string };

/** How much of the terrain within render distance the client holds. */
interface TerrainStreamingSnapshot {
  render_distance: number;
  loaded_chunks: number;
  missing_chunks: number;
}

/** The weather conditions the overworld atmosphere can be in (see @lorahworld/common/Atmosphere). */
type WeatherCondition = "clear" | "cloudy" | "fog" | "rain" | "storm";

/** The server's acknowledgement of a setWeather command, as far as the bot reads it. */
type SetWeatherAck =
  | { ok: true; weather: WeatherCondition; worlds: string[] }
  | { ok: false; reason: string };

/** The server's acknowledgement of a setTime command, as far as the bot reads it. */
type SetTimeAck =
  | { ok: true; daylight_cycle: number; worlds: string[] }
  | { ok: false; reason: string };

/**
 * The sky shots, in shooting order: clear weather at a fixed time of day
 * (0 sunrise, 0.25 noon, 0.5 sunset, 0.75 midnight), with the first-person
 * camera aimed where the sky holds something. Yaw as the debug handle takes
 * it (0 faces south, +z; PI faces north), pitch in radians up from level.
 *
 * - Midnight, looking north over the horizon: the stars, which wheel round
 *   a pole in the northern sky.
 * - Midnight again, looking up into the south: the moon. A setTime
 *   rebases the world's clock onto its first day, and a world's first
 *   midnight has a full moon (common `Atmosphere/moon.ts`) — not a blood
 *   moon — standing due south ~0.96 rad up (the noon sun's place), just
 *   above the middle of a view pitched 0.8 up.
 * - Early morning, looking at the sun: it rises due east and climbs through
 *   the southern sky (the client's celestial-sphere.ts), which at phase 0.08
 *   puts it at yaw ~1.26 and ~0.41 rad up — just above the middle of a view
 *   pitched 0.3 up, with the terrain along the bottom.
 */
const SKY_SHOTS = [
  { id: "sky-night-stars", phase: 0.75, yaw: Math.PI, pitch: 0.3 },
  { id: "sky-full-moon", phase: 0.75, yaw: 0, pitch: 0.8 },
  { id: "sky-morning-sun", phase: 0.08, yaw: 1.26, pitch: 0.3 },
] as const satisfies readonly { id: string; phase: number; yaw: number; pitch: number }[];

/** The weather conditions captured, in shooting order (the last one is left in place). */
const WEATHER_SHOTS = [
  { weather: "clear", id: "weather-clear" },
  { weather: "cloudy", id: "weather-cloudy" },
  { weather: "fog", id: "weather-fog" },
  { weather: "rain", id: "weather-rain" },
  { weather: "storm", id: "weather-storm" },
] as const satisfies readonly { weather: WeatherCondition; id: string }[];

declare global {
  interface Window {
    __lorahworldDebug?: LorahworldGameDebugHandle;
  }
}

const READY_TIMEOUT_MS = 240_000;
const PAGE_TIMEOUT_MS = 120_000;
/**
 * How long the loading screen may take to lift. On the GPU-less runner the
 * game renders in software at a few frames a second, and the second
 * player's page loads while the first player's keeps rendering the world
 * (drawn small meanwhile, BACKGROUND_VIEWPORT) — its shader warm-up and the
 * loading screen's own settle frames then run at a frame or less a second;
 * with the sky, weather and ambient life it takes minutes there (the job
 * reaches player two about 8 of its 25 minutes in).
 */
const GAME_VIEW_TIMEOUT_MS = 480_000;
const VIEWPORT = { width: 1440, height: 810 } as const;
/**
 * The viewport of a page whose view is not shot: player two's throughout,
 * and player one's while player two's page loads. Both pages share the
 * browser's one software GPU process, and drawing the world at full size
 * there slows the loading page's shader compiles about fivefold (player
 * two's load took 196 s locally beside a full-size player one, 69 s with
 * both small, and minutes more on the runner). Software rendering costs by
 * the pixel, so a small view frees most of it; player one's shot is taken
 * back at full size.
 */
const BACKGROUND_VIEWPORT = { width: 320, height: 180 } as const;
/**
 * A phone held sideways, for the touch controls shot: the viewport of a
 * common phone in landscape, drawn at 2× like a phone screen, emulating a
 * touch screen — a coarse primary pointer is what turns the client's
 * on-screen controls on (see the client's mobile-touch-controls skill).
 */
const PHONE_CONTEXT = {
  viewport: { width: 844, height: 390 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
} as const;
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
 * How long a time-of-day change takes to show: the sky, light, sun and stars
 * ease toward the new time over a couple of seconds, like a weather change.
 */
const SKY_SETTLE_MS = 6_000;
/**
 * How long to wait for a requested weather change to reach the client. The
 * server switches on its next tick, but the page's main thread — which both
 * the socket acknowledgement and the timeSync carrying the new weather have
 * to get through — is starved for seconds at a time by software-rendered
 * WebGL on a GPU-less runner, so this is a ceiling, not an expectation.
 */
const WEATHER_CHANGE_TIMEOUT_MS = 90_000;
/**
 * How long to wait for the mobs of a world just turned no-mobs to be gone
 * from the client (the server clears them on its next tick; the despawn
 * events then have to get through the same starved main thread).
 */
const MOB_CLEAR_TIMEOUT_MS = 90_000;
/**
 * How long to wait for every chunk within render distance to stream in
 * before an in-world shot. A ceiling, not an expectation: the larger render
 * distance is streamed in a handful of terrain queries, but each payload is
 * applied on the page's main thread between software-rendered frames. A
 * timeout is logged and the capture carries on with what has loaded.
 */
const TERRAIN_STREAMING_TIMEOUT_MS = 120_000;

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
 * Seed the client's persisted render distance store (the game menu's
 * slider), exactly as the zustand persist middleware would have written it,
 * so the in-world shots stream more terrain than the default.
 */
function renderDistanceSeed(renderDistance: number): string {
  return JSON.stringify({
    state: { renderDistance },
    version: 1,
  });
}

/**
 * Seed the client's persisted graphics settings with a fixed, full
 * resolution: on the GPU-less runner the game draws a few frames a second,
 * so the default "Auto" resolution would soon draw the shots with fewer
 * pixels. Everything else in the store stays at its default.
 */
function graphicsSettingsSeed(): string {
  return JSON.stringify({
    state: { resolutionScale: "100" },
    version: 1,
  });
}

/**
 * Seed the client's persisted sound settings with the music turned all the
 * way down, so the game never starts its soundtrack (`isMusicAudible`): its
 * synth voices and convolver hall would otherwise run on every game page
 * for the whole capture. Nothing is listened to here, and on the GPU-less
 * runner the heaviest shot — two software-rendered game pages at once, for
 * the multiplayer scene — needs every core it can get. The other volumes
 * keep their defaults (the ambience runs, as before the music existed).
 */
function audioSettingsSeed(): string {
  return JSON.stringify({
    state: { master_volume: 1, music_volume: 0, ambience_volume: 0.8, effects_volume: 1, muted: false },
    version: 1,
  });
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

/**
 * A browser context whose localStorage is pre-seeded for the given player:
 * the connection settings (server url + uid), the render distance, a fixed
 * full resolution and the music turned down.
 *
 * It also asks for reduced motion, which holds the title screen's sky still
 * (its glows and twinkling stars stop under `prefers-reduced-motion`). On the
 * GPU-less runner every animating frame is composited in software: the sky
 * alone kept all four of the runner's cores busy, slowing the dev server's
 * page compiles until a navigation timed out. A still sky also shoots the
 * same on every run, where a twinkle would be caught at a random phase.
 */
async function newPlayerContext(
  browser: Browser,
  playerUid: string,
  device: typeof PHONE_CONTEXT | { viewport: { width: number; height: number } } = { viewport: VIEWPORT },
): Promise<BrowserContext> {
  const context = await browser.newContext({
    ...device,
    reducedMotion: "reduce",
  });
  // Every wait in the capture already allows PAGE_TIMEOUT_MS, but plain
  // actions (fill, click) fall back to Playwright's 30s default. On the
  // GPU-less runner a page can stall for the better part of a minute while
  // the other player's software-rendered game page has the CPU (the lobby
  // has been seen to take 45s to settle before the create-character form
  // could be used), so give actions the same generous allowance.
  context.setDefaultTimeout(PAGE_TIMEOUT_MS);
  await context.addInitScript(
    (entries: readonly (readonly [string, string])[]): void => {
      for (const [key, value] of entries) {
        window.localStorage.setItem(key, value);
      }
    },
    [
      ["server-connection-settings", connectionSettingsSeed(playerUid)],
      ["render-distance", renderDistanceSeed(RENDER_DISTANCE)],
      ["graphics-settings", graphicsSettingsSeed()],
      ["audio-settings", audioSettingsSeed()],
    ] as const,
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
 * Visit the characters page and make sure this session has a selected
 * character: pick it from "Your characters" when it already exists (a
 * persistent database across runs), otherwise create it. Creation
 * auto-selects, and the selection persists to localStorage so /game/play can
 * be visited directly.
 *
 * The characters page rather than the lobby: a player with no characters is
 * redirected from the lobby into the guided welcome flow, and the characters
 * page's plain create form is the faster, stabler way to seed the bot's one.
 */
async function selectOrCreateCharacter(
  page: Page,
  characterName: string,
): Promise<void> {
  log("navigating to the characters page...");
  await page.goto(`${CLIENT_URL}/game/characters`, {
    waitUntil: "domcontentloaded",
    timeout: PAGE_TIMEOUT_MS,
  });
  // The create-character form renders once the character list resolves over
  // the socket.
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
    // Exact: the page's empty state also offers "Create your first character".
    await page.getByRole("button", { name: "Create", exact: true }).click();
  }

  // Selecting (or creating, which auto-selects) marks the character's row.
  await page
    .getByRole("button", { name: characterName, exact: true, pressed: true })
    .waitFor({ state: "visible", timeout: PAGE_TIMEOUT_MS });
}

/**
 * The guided welcome a player gets the first time they join a server. On a
 * fresh database the lobby would redirect the bot here by itself; visiting it
 * directly captures the same first step whether or not the bot's character
 * already exists from an earlier run.
 */
async function captureFirstJoinWelcome(page: Page): Promise<void> {
  log("navigating to the first-join welcome flow...");
  await page.goto(`${CLIENT_URL}/game/welcome`, {
    waitUntil: "domcontentloaded",
    timeout: PAGE_TIMEOUT_MS,
  });
  // The name step renders immediately; the header fills in with the server's
  // name once its config arrives over the socket.
  await page
    .locator("#first-join-character-name")
    .waitFor({ state: "visible", timeout: PAGE_TIMEOUT_MS });
  await page.waitForTimeout(UI_SETTLE_MS);
  await screenshot(page, "first-join-welcome");
}

async function captureGameLobby(page: Page): Promise<void> {
  await selectOrCreateCharacter(page, CHARACTER_NAME);
  log("navigating to the game lobby...");
  await page.goto(`${CLIENT_URL}/game/lobby`, {
    waitUntil: "domcontentloaded",
    timeout: PAGE_TIMEOUT_MS,
  });
  // The lobby renders once the server announces its config over the socket
  // and lists the bot's characters; the selected one enables the join button.
  await page
    .getByRole("link", { name: `Join game as ${CHARACTER_NAME}` })
    .waitFor({ state: "visible", timeout: PAGE_TIMEOUT_MS });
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
 * Clear the world of mobs through the client's debug handle (the admin
 * setMobSpawning command over the page's own socket, switching the world to
 * no-mobs — not peaceful, which keeps its animals): the server stops
 * spawning mobs and clears the ones already roaming on its next tick, and
 * the client drops them as the despawn events arrive. Waiting for the
 * client to see no mobs left — rather than for the acknowledgement — is
 * what guarantees the scene being screenshotted is mob-free; a refusal
 * (the bot's uid is not an admin) fails the capture loudly instead.
 *
 * Idempotent: the workflow already boots the world with no mobs
 * (DEFAULT_MOB_SPAWNING=no-mobs), in which case this only confirms it.
 * Against a persistent database whose world row still says standard (or
 * peaceful), it is what clears the world — and the setting is persisted, so
 * it sticks for later runs.
 */
async function clearWorldOfMobs(page: Page): Promise<void> {
  log("switching the world to no-mobs (no mob spawns, existing mobs cleared)...");
  const outcome:
    | { kind: "ack"; ack: SetMobSpawningAck }
    | { kind: "timeout"; message: string } = await page.evaluate(
    async (): Promise<
      | { kind: "ack"; ack: SetMobSpawningAck }
      | { kind: "timeout"; message: string }
    > => {
      const debugHandle = window.__lorahworldDebug;
      if (!debugHandle) {
        throw new Error("window.__lorahworldDebug is not exposed!");
      }
      try {
        return { kind: "ack", ack: await debugHandle.setMobSpawning("no-mobs") };
      } catch (e: unknown) {
        return {
          kind: "timeout",
          message: e instanceof Error ? e.message : String(e),
        };
      }
    },
  );
  if (outcome.kind === "ack") {
    if (!outcome.ack.ok) {
      throw new Error(
        `The server refused to clear the world of mobs: ${outcome.ack.reason} ` +
          "(is the bot's player uid listed in the game server's ADMIN_UIDS?)",
      );
    }
    log(
      `server set mob spawning to ${outcome.ack.mob_spawning} in ${outcome.ack.worlds.join(", ")}` +
        ` (live: ${outcome.ack.live_worlds.join(", ") || "none"})`,
    );
  } else {
    log(`no acknowledgement in time (${outcome.message}); waiting for the mobs to clear`);
  }

  await page.waitForFunction(
    (): boolean => {
      const debugHandle = window.__lorahworldDebug;
      return (
        Boolean(debugHandle) &&
        Object.keys(debugHandle!.getMobPositions()).length === 0
      );
    },
    undefined,
    { timeout: MOB_CLEAR_TIMEOUT_MS, polling: 500 },
  );
  log("client sees no mobs in the world");
}

/**
 * Wait for every chunk within render distance of the player to stream in,
 * so a shot at the larger render distance is not taken over half-loaded
 * terrain. Best-effort: a timeout is logged with what did load and the
 * capture carries on.
 */
async function waitForTerrainToStream(page: Page, label: string): Promise<void> {
  log(`[${label}] waiting for terrain within render distance to stream in...`);
  try {
    await page.waitForFunction(
      (): boolean => {
        const streaming = window.__lorahworldDebug?.getTerrainStreaming();
        return Boolean(streaming) && streaming!.missing_chunks === 0;
      },
      undefined,
      { timeout: TERRAIN_STREAMING_TIMEOUT_MS, polling: 1_000 },
    );
  } catch (e: unknown) {
    const snapshot = await page
      .evaluate(() => window.__lorahworldDebug?.getTerrainStreaming() ?? null)
      .catch((): null => null);
    log(
      `[${label}] terrain did not fully stream in within ${TERRAIN_STREAMING_TIMEOUT_MS}ms ` +
        `(${snapshot ? `${snapshot.loaded_chunks} loaded, ${snapshot.missing_chunks} missing at render distance ${snapshot.render_distance}` : "no snapshot"}); ` +
        `continuing: ${e instanceof Error ? e.message : String(e)}`,
    );
    return;
  }
  const snapshot = await page.evaluate(
    () => window.__lorahworldDebug?.getTerrainStreaming() ?? null,
  );
  log(
    `[${label}] terrain streamed in` +
      (snapshot
        ? ` (${snapshot.loaded_chunks} chunks at render distance ${snapshot.render_distance})`
        : ""),
  );
}

/**
 * Set the time of day in every world through the client's debug handle (the
 * admin setTime command over the page's own socket). A refusal (the bot's
 * uid is not an admin) fails the capture loudly. There is no client-side
 * mirror of the clock to poll, so a timed-out acknowledgement — the page's
 * main thread starved by software-rendered WebGL, not the server failing to
 * apply it — is only logged, and the caller's settle time covers the rest.
 */
async function setWorldTime(page: Page, phase: number): Promise<void> {
  log(`setting the time of day to ${phase}...`);
  const outcome: { kind: "ack"; ack: SetTimeAck } | { kind: "timeout"; message: string } =
    await page.evaluate(
      async (
        daylight_cycle: number,
      ): Promise<{ kind: "ack"; ack: SetTimeAck } | { kind: "timeout"; message: string }> => {
        const debugHandle = window.__lorahworldDebug;
        if (!debugHandle) {
          throw new Error("window.__lorahworldDebug is not exposed!");
        }
        try {
          return { kind: "ack", ack: await debugHandle.setTime(daylight_cycle) };
        } catch (e: unknown) {
          return { kind: "timeout", message: e instanceof Error ? e.message : String(e) };
        }
      },
      phase,
    );
  if (outcome.kind === "timeout") {
    log(`no acknowledgement in time (${outcome.message}); carrying on`);
    return;
  }
  if (!outcome.ack.ok) {
    throw new Error(
      `The server refused to set the time to ${phase}: ${outcome.ack.reason} ` +
        "(is the bot's player uid listed in the game server's ADMIN_UIDS?)",
    );
  }
  log(`server set the time to ${outcome.ack.daylight_cycle} in ${outcome.ack.worlds.join(", ")}`);
}

/**
 * The sky's sun and stars (SKY_SHOTS) under clear weather, from the
 * first-person view captureWeather leaves the page in. The last shot leaves
 * the world in the early morning, about where a freshly booted world's clock
 * would be by now, for the multiplayer shot that follows.
 */
async function captureSky(page: Page): Promise<void> {
  await setWorldWeather(page, "clear");
  for (const shot of SKY_SHOTS) {
    await setWorldTime(page, shot.phase);
    await page.evaluate(
      ({ yaw, pitch }: { yaw: number; pitch: number }): void => {
        window.__lorahworldDebug?.setCameraOrientation(yaw, pitch);
      },
      { yaw: shot.yaw, pitch: shot.pitch },
    );
    await page.waitForTimeout(SKY_SETTLE_MS);
    await screenshot(page, shot.id);
  }
}

/**
 * The overworld sky in each weather condition, from the first-person view
 * captureSpawnArea leaves the page in (level at the horizon, so the sky
 * fills the top of the frame). Each shot waits for the client to see the
 * new condition and then for it to ease the sky, light and rain over. Then,
 * with the sky cleared again, the sun and the stars (captureSky).
 *
 * Ends by swapping back to third person: rain and the first-person view are
 * the heaviest things the software-rendered page draws, and the multiplayer
 * capture that follows needs player one responsive (a page stalled for
 * longer than the game socket's ping timeout gets dropped by the server), so
 * it is handed the same clear-sky third-person world the spawn shot was
 * taken in.
 */
async function captureWeather(page: Page): Promise<void> {
  for (const shot of WEATHER_SHOTS) {
    await setWorldWeather(page, shot.weather);
    await page.waitForTimeout(WEATHER_SETTLE_MS);
    await screenshot(page, shot.id);
  }

  await captureSky(page);
  log("swapping back to the third-person view...");
  await page.keyboard.press("KeyV");
  await page.waitForTimeout(UI_SETTLE_MS);
}

/**
 * Wait for the game view: the canvas mounts under the loading screen once
 * every loading gate (connection, join, spawn, terrain, ...) reports ready,
 * and the loading screen fades out once the view has drawn the world —
 * until then it would take the clicks meant for the canvas.
 */
async function waitForGameView(page: Page): Promise<void> {
  await page
    .locator("canvas")
    .first()
    .waitFor({ state: "visible", timeout: PAGE_TIMEOUT_MS });
  await page
    .getByRole("progressbar", { name: "Loading progress" })
    .waitFor({ state: "detached", timeout: GAME_VIEW_TIMEOUT_MS });
}

async function captureSpawnArea(page: Page): Promise<void> {
  log("navigating to the game (spawn area)...");
  await page.goto(`${CLIENT_URL}/game/play`, {
    waitUntil: "domcontentloaded",
    timeout: PAGE_TIMEOUT_MS,
  });
  await waitForGameView(page);

  // Nothing that moves on its own may be in frame: the world is switched to
  // no-mobs (spawns off, roaming mobs and animals cleared) before anything
  // is shot, and the larger render distance is given time to stream in.
  await clearWorldOfMobs(page);
  await waitForTerrainToStream(page, "capture");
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

  // The arrival into the world, held a moment into the camera's swoop
  await captureArrivalSwoop(page);

  // Swap to first person (V key), which starts level at the horizon.
  log("swapping to the first-person view...");
  await page.keyboard.press("KeyV");
  await page.waitForTimeout(UI_SETTLE_MS);
  await screenshot(page, "spawn-area-first-person");
}

/** How far into the arrival into the world the swoop shot is held, in seconds. */
const ARRIVAL_SWOOP_SHOT_SECONDS = 0.9;

/**
 * The arrival into the world (the client's `world-arrival/`): the camera on
 * its way down from the high shot, the mist lifting and the iris opening,
 * the HUD still held back. The real arrival is over long before the bot's
 * settle waits end, and a software-rendered page draws too few frames of it
 * to catch one, so the debug handle holds it at a moment of it, then lets it
 * end before the shots that follow.
 */
async function captureArrivalSwoop(page: Page): Promise<void> {
  log("holding the arrival a moment into the camera's swoop...");
  await page.evaluate(
    (seconds: number): void => window.__lorahworldDebug?.pinWorldArrival(seconds),
    ARRIVAL_SWOOP_SHOT_SECONDS,
  );
  await page.waitForTimeout(UI_SETTLE_MS);
  await screenshot(page, "arrival-swoop");
  await page.evaluate((): void => window.__lorahworldDebug?.pinWorldArrival(null));
  await page.waitForTimeout(UI_SETTLE_MS);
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
  // Only player one's view of player two is shot, so player two's page is drawn small
  const secondPlayerContext = await newPlayerContext(browser, SECOND_PLAYER_UID, {
    viewport: BACKGROUND_VIEWPORT,
  });
  try {
    const secondPlayerPage = await secondPlayerContext.newPage();
    wirePageLogging(secondPlayerPage, "capture:player-two");

    await selectOrCreateCharacter(secondPlayerPage, SECOND_CHARACTER_NAME);
    log(`second player joining the game as '${SECOND_CHARACTER_NAME}'...`);
    await playerOnePage.setViewportSize(BACKGROUND_VIEWPORT);
    try {
      await secondPlayerPage.goto(`${CLIENT_URL}/game/play`, {
        waitUntil: "domcontentloaded",
        timeout: PAGE_TIMEOUT_MS,
      });
      await waitForGameView(secondPlayerPage);
    } finally {
      await playerOnePage.setViewportSize(VIEWPORT);
    }
    // The world already spawns no mobs (captureSpawnArea made it so), so
    // player two joining spawns nothing that could wander into the shot.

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

/**
 * The touch controls, on a phone held sideways. The first player rejoins
 * from a phone-sized, touch-emulating context of their own (after the
 * desktop context has left — two sockets on one uid are one player to the
 * server), and the HUD is shot with the movement stick, the action
 * buttons, the menu row, the compact hotbar and the fullscreen offer in
 * place. The world is still no-mobs and clear from the earlier shots.
 */
async function captureTouchControls(browser: Browser): Promise<void> {
  log("rejoining from a phone-sized touch context for the touch controls shot...");
  const context = await newPlayerContext(browser, PLAYER_UID, PHONE_CONTEXT);
  try {
    const page = await context.newPage();
    wirePageLogging(page, "capture:phone");
    await selectOrCreateCharacter(page, CHARACTER_NAME);
    log("phone context joining the game...");
    await page.goto(`${CLIENT_URL}/game/play`, {
      waitUntil: "domcontentloaded",
      timeout: PAGE_TIMEOUT_MS,
    });
    await waitForGameView(page);
    await waitForTerrainToStream(page, "capture:phone");
    // The touch layer mounts with the HUD once the device reads as touch-first
    await page
      .getByRole("slider", { name: "Movement stick" })
      .waitFor({ state: "visible", timeout: PAGE_TIMEOUT_MS });
    await page.waitForTimeout(SCENE_SETTLE_MS);
    await screenshot(page, "touch-controls-phone");
  } finally {
    await context.close();
  }
}

async function main(): Promise<void> {
  log(`client: ${CLIENT_URL}`);
  log(`game server: ${GAME_SERVER_URL}`);
  log(`player uid: ${PLAYER_UID}`);
  log(`render distance: ${RENDER_DISTANCE} chunks`);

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

    await captureFirstJoinWelcome(page);
    await captureGameLobby(page);
    await captureCharacterEditor(page);
    await captureSpawnArea(page);
    await captureWeather(page);
    await captureMultiplayer(browser, page);
    // The phone shot rejoins as the same player, so the desktop context
    // leaves first
    await context.close();
    await captureTouchControls(browser);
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

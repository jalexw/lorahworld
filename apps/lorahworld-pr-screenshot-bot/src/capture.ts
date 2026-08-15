// capture.ts
//
// Drives a headless Chromium (Playwright) against a locally running
// Lorahworld stack and captures screenshots of the game lobby, the spawn
// area, a two-player multiplayer shot, and the character editor. The stack
// must be running in insecure dev mode
// (DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true on both client and server)
// so the bot can self-declare player uids without an auth server — see
// "Local dev without the auth server" in the repo CLAUDE.md.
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
}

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
 * Player one is already in the world (captureSpawnArea ran first, leaving the
 * view in first person). Spawn locations are randomized around the spawn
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

    // Back to third person (captureSpawnArea left the view in first person),
    // so the shot shows both characters: player one from behind, player two
    // down the aim ray with their health bar.
    log("swapping player one back to the third-person view...");
    await playerOnePage.keyboard.press("KeyV");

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
        // The third-person camera hangs straight behind player one, so aiming
        // dead-on would hide player two behind player one's own model; the
        // yaw offset swings player two out beside player one's silhouette
        // with both still in frame.
        const AIM_YAW_OFFSET_RADIANS = 0.35;
        // Yaw convention: 0 faces +z, forward = (sin yaw, 0, cos yaw).
        const yaw: number =
          Math.atan2(other[0] - self[0], other[2] - self[2]) +
          AIM_YAW_OFFSET_RADIANS;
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

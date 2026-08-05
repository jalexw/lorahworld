// capture.ts
//
// Drives a headless Chromium (Playwright) against a locally running
// Lorahworld stack and captures screenshots of the game lobby, the spawn
// area, and the character editor. The stack must be running in insecure dev
// mode (DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true on both client and server)
// so the bot can self-declare a player uid without an auth server — see
// "Local dev without the auth server" in the repo CLAUDE.md.
//
// Environment:
//   LORAHWORLD_CLIENT_URL       (default http://localhost:4268)
//   LORAHWORLD_GAME_SERVER_URL  (default http://localhost:4269)
//   SCREENSHOTS_OUT_DIR         (default ./screenshots)
//   SCREENSHOT_PLAYER_UID       (default fixed uuid; any uuid works)
//   PW_CHROMIUM_EXECUTABLE      (optional chromium binary override; when
//                                unset, Playwright's own managed browser is
//                                used — run `bunx playwright install chromium`)

import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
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
function connectionSettingsSeed(): string {
  return JSON.stringify({
    state: {
      settings: {
        game_server_url: GAME_SERVER_URL,
        game_server_password: "",
        uid: PLAYER_UID,
      },
    },
    version: 0,
  });
}

/**
 * Visit the lobby and make sure the bot has a selected character: pick the
 * bot's character from "Your characters" when it already exists (a persistent
 * database across runs), otherwise create it. Creation auto-selects, and the
 * selection persists to localStorage so /game/play can be visited directly.
 */
async function captureGameLobby(page: Page): Promise<void> {
  log("navigating to the game lobby...");
  await page.goto(`${CLIENT_URL}/game/lobby`, {
    waitUntil: "domcontentloaded",
    timeout: PAGE_TIMEOUT_MS,
  });
  // The lobby renders once the server announces its config over the socket;
  // the create-character form renders once the character list resolves.
  const createNameInput = page.locator("#new-character-name");
  await createNameInput.waitFor({ state: "visible", timeout: PAGE_TIMEOUT_MS });

  const existingCharacter = page.getByRole("button", {
    name: CHARACTER_NAME,
    exact: true,
  });
  if ((await existingCharacter.count()) > 0) {
    log(`selecting existing character '${CHARACTER_NAME}'...`);
    await existingCharacter.first().click();
  } else {
    log(`creating character '${CHARACTER_NAME}'...`);
    await createNameInput.fill(CHARACTER_NAME);
    await page.getByRole("button", { name: "Create" }).click();
  }

  // Selecting (or creating, which auto-selects) enables the join button.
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
 * The mouse-look pitch starts at the third-person default: 28 degrees below
 * the horizon. Dragging the pointer-locked mouse up by this many pixels
 * levels the first-person view at the horizon (0.4887 rad divided by the
 * client's 0.0025 rad-per-pixel look sensitivity). If those client defaults
 * ever drift, the first-person shot just tilts a little; nothing breaks.
 */
const FIRST_PERSON_LEVELING_MOUSE_PIXELS = 195;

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

  // Click the canvas to engage pointer-locked mouse look, which also hides
  // the "Click to look around" HUD hint before the shots. Best-effort: both
  // views render fine without the lock, so the capture carries on either way.
  const viewportCenter = {
    x: VIEWPORT.width / 2,
    y: VIEWPORT.height / 2,
  } as const;
  await page.mouse.click(viewportCenter.x, viewportCenter.y);
  await page.waitForTimeout(1_000);
  const pointerLocked: boolean = await page.evaluate(
    (): boolean => document.pointerLockElement !== null,
  );
  log(`pointer lock ${pointerLocked ? "engaged" : "unavailable"}`);

  // Default view: behind-the-back third person.
  await screenshot(page, "spawn-area-third-person");

  // Swap to first person (V key) and, when mouse look is available, drag the
  // view up to the horizon — the camera keeps the third-person downward
  // pitch, which from eye height would mostly frame the ground.
  log("swapping to the first-person view...");
  await page.keyboard.press("KeyV");
  if (pointerLocked) {
    await page.mouse.move(
      viewportCenter.x,
      viewportCenter.y - FIRST_PERSON_LEVELING_MOUSE_PIXELS,
      { steps: 10 },
    );
  }
  await page.waitForTimeout(UI_SETTLE_MS);
  await screenshot(page, "spawn-area-first-person");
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
    const context = await browser.newContext({ viewport: VIEWPORT });
    await context.addInitScript(
      ([key, value]: readonly [string, string]): void => {
        window.localStorage.setItem(key, value);
      },
      ["server-connection-settings", connectionSettingsSeed()] as const,
    );

    const page = await context.newPage();
    // Surface page-side problems in the CI log; a crashed page otherwise
    // fails much later with an opaque timeout.
    page.on("pageerror", (err): void => {
      console.error(`[capture][pageerror] ${String(err).slice(0, 500)}`);
    });
    page.on("console", (msg): void => {
      if (msg.type() === "error") {
        console.error(`[capture][console.error] ${msg.text().slice(0, 500)}`);
      }
    });

    await captureGameLobby(page);
    await captureCharacterEditor(page);
    await captureSpawnArea(page);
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

---
name: mobile-touch-controls
description: Lorahworld's mobile and touch-screen support — how the client decides a device is touch-first or phone-sized (the media queries and the game menu's "Touch controls" preference), the on-screen controls (the virtual movement stick that walks along its own analog heading and sprints at the rim, the Attack / Use / Jump / Crouch buttons that press the same code the mouse buttons do, the top-right menu row for the chat, inventory, skills, crafting, map, emotes, players, fullscreen and game menu, drag-to-look on the canvas), how the HUD rearranges around them (compact hotbar, player panel top-left, the chat moved clear of the stick, safe-area insets), the shared "aim engaged" gate that replaces pointer-lock-only checks, the fullscreen offer on phone-sized screens (the Fullscreen API with its WebKit prefixes, the landscape lock, the lobby's "Join fullscreen", the game menu's toggle, the web app manifest for iPhones and the "Add to Home Screen" hint they get instead, hidden once launched from the home screen), the game page's viewport, and the pure modules and tests behind all of it. Use when the user mentions mobile, phones, tablets, touch, touch screens, a joystick or virtual stick, on-screen buttons, drag to look, fullscreen, landscape or portrait, the safe area or notch, pinch zoom, "add to home screen", the web app manifest, pointer: coarse, or the game not fitting a small screen.
---

# Mobile & touch controls

All paths are under `apps/lorahworld-client/src/`. The game is the same
game on a phone: the server sees the same wire inputs (`ClientControlsInput`)
and the same action requests; only how the client produces them changes.

## Deciding the device (`lib/InputDevice.ts`)

| What | Where | Rule |
| --- | --- | --- |
| Touch-first device | `COARSE_POINTER_MEDIA_QUERY` = `(pointer: coarse)` | The primary pointer is a finger (phones, tablets). A touchscreen laptop reports a fine pointer — its mouse — so it keeps the mouse controls unless the player turns touch on. |
| Phone-sized viewport | `PHONE_SIZE_MEDIA_QUERY` = `(max-width: 767px), (max-height: 500px)` | Narrow in portrait or short in landscape. Gates the fullscreen offer and the lobby's "Join fullscreen". |
| Preference | `touchControlsPreferenceSchema` (`auto` / `on` / `off`), `TOUCH_CONTROLS_PREFERENCE_LABELS`, `resolveTouchControlsEnabled(preference, coarsePointer)` | The game menu's "Touch Controls" select; persisted by `game/stores/useTouchControlsPreferenceStore.ts` (localStorage key `touch-controls`, re-parsed on rehydration). `on` is how to try the touch layer with a mouse. |

`game/controls/useSyncTouchControlsEnabled.ts` (mounted once, by
`hud/HeadsUpDisplay.tsx`) resolves the two into
`game/stores/useTouchControlsStore.ts` (`enabled`) — what every control and
HUD piece reads — and lets go of whatever the touch controls held when they
turn off or the page loses focus / is hidden (the keyboard does the same
with its keys). `hooks/useMediaQuery.ts` evaluates the queries (false on the
server and before hydration, so nothing touch-only renders in SSR).

## The aim is engaged, not just pointer-locked (`game/controls/aim-engaged.ts`)

With a mouse, the game owns the aim while the pointer is locked (the first
click on the canvas acquires it). With the touch controls on there is no
lock to acquire, so `isAimEngaged()` / `useAimEngaged()` =
`usePointerLockStore.locked || useTouchControlsStore.enabled ||
useGamepadStore.active` (a gamepad in use — see `gamepad-controls`) is the
one gate: the crosshair (`hud/Crosshair.tsx`), the farm and chest hints, the
bow's charge ring, the block placement preview, the mining controller's and
bow controller's "may keep going" checks, and the context-menu suppression
all ask it. **Never add a new `locked`-only gate**: ask `isAimEngaged()`.
`usePointerLockMouseLook` still locks on a real mouse click (its `click`
has `pointerType === "mouse"`); with touch on, taps never ask for the lock.

## Movement: one `MovementIntent` (`game/controls/movement-intent.ts`)

`useGameLoop` builds the frame's intent from both sources and
`useMovementControls.handleMovement(intent, dt)` turns it into the wire
input:

- `movementIntentFromKeys(keys)` — WASD / arrows, Space, Ctrl or C, Shift (the key map used to live inline in `useMovementControls`).
- `movementIntentFromTouch({ stick, jump, crouch })` — a stick pushed past `JOYSTICK_DEAD_ZONE` is `forward: true` with a **`headingOffset`** (radians added to the camera yaw the input is relative to), so the character walks exactly where the thumb points instead of snapping to the eight key directions; at `JOYSTICK_SPRINT_THRESHOLD` (the rim) in the forward half it sprints; the jump button is held, the crouch button is a toggle.
- `mergeMovementIntents(keyboard, touch, gamepad)` — the first stick pushed (the touch stick, then a gamepad's — `movementIntentFromGamepad`, see `gamepad-controls`) decides the direction (direction sets are never mixed); jump / crouch / sprint are held if any source holds them.

`handleMovement` sends `cameraYaw = yaw + headingOffset`. That is the only
thing the server sees of the stick: `movementWishDirection` rotates the
booleans by it, the prediction uses the very same input, and nothing else
reads the input's yaw except the admin `/rift` facing. The character still
faces its velocity (`useCharacterRotationController`), so it turns toward
the walk.

The stick's arithmetic is `game/controls/virtual-joystick.ts`
(`joystickVectorFromPointer`, `joystickMagnitude`, `isJoystickEngaged`,
`isJoystickSprinting`, `joystickHeadingOffset` — in the yaw convention
where turning right *decreases* the yaw —, `joystickKnobOffset`), all pure
and tested; `game/stores/useTouchInputStore.ts` holds what the touch
controls hold right now (`stick`, `jump`, `crouch`, plus `interacted` for
the hint) the way the keyboard hook holds its keys.

## Actions: the same two hands (`game/controls/game-actions.ts`)

`useCombatControls` now returns an `IGameActions` — `pressPrimary` /
`releasePrimary` (the "attack" hand: swing, cast, draw and loose a bow, hold
to mine) and `pressSecondary` (the "use" hand: place, eat, open a chest,
harvest, till, sow, the focus's second spell, lower a drawn bow). Its mouse
listeners call `press(0 | 2)` / `release()` after the pointer-lock check;
the touch buttons call the returned actions straight. The menu, dialog,
dead-player, cooldown and reach gates are inside `press`, so a tap obeys
every rule a click does. `NO_GAME_ACTIONS` is the no-op before mount.

## Looking: drag the canvas (`game/controls/useTouchLook.ts`)

Mounted beside `usePointerLockMouseLook` in `game/camera.tsx`. While touch
is on, the first finger (`pointerType` touch or pen) to land on the canvas
is captured and its movement goes to
`useCameraOrientationStore.applyMouseLookDelta(dx, dy, mode, TOUCH_LOOK_SENSITIVITY)`
(`lib/CameraSettings.ts`; twice the mouse's radians per pixel — a thumb
has far less travel). Frozen while dead, like the mouse. HUD buttons are
not the canvas, so a thumb on them never looks; the joystick captures its
own pointer so a thumb wandering off its ring keeps steering. It sets the
canvas's `touch-action: none` while on.

## The HUD (`game/hud/touch/`)

| File | Role |
| --- | --- |
| `TouchControls.tsx` | The layer, mounted by `HeadsUpDisplay` with the actions; renders nothing while touch is off. |
| `VirtualJoystick.tsx` | Bottom-left (`JOYSTICK_RADIUS_PX` 56, a 160px hit area): captures its pointer, moves the knob on the DOM (no re-render per move), writes `useTouchInputStore.setStick`, lights the ring at the sprint rim (`data-sprinting`). |
| `TouchActionButton.tsx` | A round thumb button: presses on `pointerdown` (hold actions need the press at once), releases on up / cancel / lost capture, one finger per button so two can be held, `preventDefault` so no compatibility mouse events follow. |
| `TouchActionCluster.tsx` | Bottom-right 2×2: Crouch (toggle, `sm`), Use (`md`), Jump (held, `md`), Attack (held, `lg`, under the resting thumb). |
| `TouchMenuBar.tsx` | Top-right row: Chat (T), Inventory (I), Skills (K), Crafting (B), Map (M), Emotes (G), Players (the Tab list, here a dialog with a Whisper button per player — see `social`), Enter / Exit fullscreen (where supported), Game menu (Esc) — each obeying the key bindings' one-dialog-at-a-time rules through `game/controls/menu-dialog-toggles.ts` (`toggleMenuDialog`, `openGameMenu`, which a gamepad's buttons call too); on a phone held upright it folds into rows of three. |
| `TouchControlsHint.tsx` | One line on the controls until the first stick push or look drag (`useTouchInputStore.interacted`); the mouse-look hint hides under touch. |
| `FullscreenPrompt.tsx` | See "Fullscreen" below; draws `FullscreenOffer.tsx` or `HomeScreenHint.tsx` on the shared `PromptSurface.tsx` look. |

Around them: `Hotbar.tsx` draws compact slots (36px, 40px from `sm`) so ten
fit between the thumbs on a phone held sideways, and `AbilityBar.tsx` rides
it; `PlayerInfoPanel.tsx` moves to the top-left (the stick has the
bottom-left), its status effect row (`hud/status-effects/`) under the bars
there instead of above them, so the bars never move; `ChatOverlay.tsx` sits above the stick and shows four closed
lines instead of eight; the minimap column drops under the menu row, and
the party's frames (`hud/party/PartyFrames.tsx`, top-left without touch)
join that column under the quests. The
touch elements and these use `env(safe-area-inset-*)` offsets (Tailwind
arbitrary values such as `left-[max(0.75rem,env(safe-area-inset-left))]`)
so nothing hides under a notch or the home indicator.
`game/game.tsx`'s `<main>` is `touch-none select-none overscroll-none` with
no tap highlight or long-press callout: on a touch screen every touch is
the game's (the dialogs are portaled outside it and keep scrolling). The
inventory's slot buttons are `touch-none` so a finger dragging a stack
moves it (`useInventoryDrag`) instead of scrolling the dialog.

The dialogs over the game (inventory, skills, map, chest, game menu) use
`hud/dialog/GameDialogContent.tsx` instead of the UI library's
`DialogContent`: it hides the library's 16px corner "X" and draws a 40px
close button (the menu row's size) that clears the safe area wherever the
dialog reaches the screen's edge — on the full-screen map in fullscreen the
library's X sat in the screen's corner, and a touch screen has no Escape key
and no backdrop to tap there. The map also pads itself by the safe-area
insets. A new in-game dialog uses `GameDialogContent` too, and
`hud/dialog/GameDialogClose.tsx` for its Close buttons: with a mouse, a
click closing a dialog (those, or one outside it) takes the pointer lock
back — never with the touch controls on, which look without it.

## Fullscreen (`lib/fullscreen.ts`, `hooks/useFullscreen.ts`)

`resolveFullscreenApi(doc)` (pure, tested) resolves the standard or the
WebKit-prefixed Fullscreen API into one `IFullscreenApi`
(`supported`, `isActive`, `request`, `exit`, `changeEventName`); the
browser helpers (`enterGameFullscreen`, which also tries
`lockLandscapeOrientation`, `exitGameFullscreen`,
`subscribeToFullscreenChanges`) read the real document, and
`useFullscreen()` is the hook (`supported`, `active`, `enter`, `exit`,
`toggle`). Browsers only grant fullscreen inside a user gesture, so every
caller is a tap or click handler and the request is sent synchronously.
Where it is offered:

- `hud/touch/FullscreenPrompt.tsx` — a "Play fullscreen" pill, top-centre, over the loading screen (`game/play/game-loading-page.tsx`'s overlay) and the HUD. `lib/fullscreen-prompt.ts` (`resolveFullscreenPrompt`, pure, tested) decides which: only on a phone-sized screen, never once launched from the home screen or dismissed; where fullscreen is supported (and not active) the one-tap `FullscreenOffer`, otherwise (iPhones) the `HomeScreenHint`, whose tap unfolds the Share → Add to Home Screen → open-from-the-icon steps (and that the home screen app signs in on its own). Dismissal is `game/stores/useFullscreenPromptStore.ts` (shared by both pages and both offers, per visit).
- The lobby's `SelectedCharacterCard.tsx` adds `JoinGameFullscreenButton.tsx` ("Join fullscreen": request, then `router.push("/game/play")` — fullscreen survives the client-side navigation).
- The game menu's "Fullscreen" checkbox and the touch menu row's toggle.

iPhones have no Fullscreen API for pages, so `supported` is false there and
the fullscreen toggles are hidden; `app/manifest.ts` (display `fullscreen`,
orientation `landscape`, the `app/icon.png` icon) plus the root layout's
`appleWebApp` metadata make "Add to Home Screen" open the game without
browser bars, which is what the `HomeScreenHint` walks the player through.
`lib/home-screen-app.ts` (`isHomeScreenApp`, pure, tested) tells a home
screen launch from a tab — `navigator.standalone` (Apple web apps) or the
`(display-mode: fullscreen), (display-mode: standalone)` query — and
`hooks/useHomeScreenApp.ts` reads it (false before hydration).
The home screen icons are opaque tiles of the unicorn on the title
screen's night sky, drawn by `next/og` at build time from
`components/brand-images/AppIconTile.tsx`: `app/apple-icon.tsx` (180px,
iOS's `apple-touch-icon`) and `app/maskable-icon.png/route.tsx` (512px, the
manifest's `maskable` icon, the unicorn shrunk into Android's safe zone —
`app-icon-layout.ts` and its test).
`app/(authenticated)/game/play/layout.tsx` exports the game page's
viewport: `viewport-fit=cover` (reach under the notch; the safe-area insets
above keep the controls clear), no user scaling (every touch is a control).
The wiki and lobby keep the root layout's viewport.

## Tests

`lib/InputDevice.test.ts`, `lib/fullscreen.test.ts`,
`lib/fullscreen-prompt.test.ts`, `lib/home-screen-app.test.ts`,
`game/controls/virtual-joystick.test.ts`,
`game/controls/movement-intent.test.ts`,
`game/stores/useTouchInputStore.test.ts`. The PR screenshot bot
(`apps/lorahworld-pr-screenshot-bot`) also shoots the touch layer from a
phone-sized, touch-emulating context (`touch-controls-phone`), so the
layout can be reviewed on a PR the workflow is run for; `window.__lorahworldDebug.getCameraOrientation()`
lets tooling check a scripted look.

## Recipes

- **Add a touch button:** a `TouchActionButton` in `TouchActionCluster` (hold: `onPress` / `onRelease`; toggle: `active` + `onPress`); write its state to `useTouchInputStore` if the game loop needs it (then `movementIntentFromTouch` and its test), or call an `IGameActions` action.
- **Add a menu-row entry:** a `MenuBarButton` in `TouchMenuBar` doing what the key binding does — for a menu dialog, `toggleMenuDialog(id)` (add it to that module's `TOGGLES`), which carries the `isMenuDialogOpen` guards.
- **Change the stick's feel:** `JOYSTICK_DEAD_ZONE`, `JOYSTICK_SPRINT_THRESHOLD`, `JOYSTICK_RADIUS_PX`; look speed: `TOUCH_LOOK_SENSITIVITY`.
- **Something new that reads the aim:** gate it on `isAimEngaged()` / `useAimEngaged()`, never on the pointer lock alone.

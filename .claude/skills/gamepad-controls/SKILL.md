---
name: gamepad-controls
description: Lorahworld's gamepad (controller) support in the web client — the Gamepad API read every frame ahead of the input loop (standard mapping only, the pad in use picked among those connected), the pure per-frame step (left stick walking along its heading, the right stick's look with a dead zone, response curve and per-second rates, the triggers' hysteresis as the attack and use hands, the crouch toggle, the sprint latch on the stick's click), the binding tables as data (the world's, the map editor's, a dialog's own — the NPC conversation's replies on the D-pad), the commands carried out through the keys' and the touch menu row's code (hotbar, ability switch, menu dialogs one at a time, throw, camera view, game menu), working the menus by focus (the D-pad or left stick moving the focus to the nearest control that way with key-like repeat, confirm clicking it — so the inventory's and chest's click-to-move moves items with no drag —, back sending Esc so a select's list closes before its dialog, the bumpers turning tabs, the right stick scrolling, Radix sliders and selects worked through their keyboard handlers, the focus ring, the button hint over menus), the pad taking the aim from the mouse and handing it back (`isAimEngaged`, the hidden cursor, the mouse taking over), the legend shown where the mouse's hint goes, prompts in the names printed on the player's own pad (Xbox / PlayStation / Nintendo families, `{token}` wording in the tutorial, the target hints and the minimap), the debug handle's `getGamepad`, and checking it all in a browser with a scripted fake pad. Use when the user mentions a gamepad, controller, joypad, menu or focus navigation with a pad, spatial navigation, Xbox or PlayStation or DualSense or Switch Pro controller, Steam Deck, thumbsticks, triggers, bumpers, the D-pad, button prompts or glyphs, controller bindings or remapping, aim with a stick, look sensitivity on a stick, playing on a TV or console-style, or the Gamepad API.
---

# Gamepad controls

All paths are under `apps/lorahworld-client/src/` unless they say otherwise.
A controller is a third way to produce the inputs the mouse and the touch
controls already produce: the same `MovementIntent`, the same `IGameActions`
hands, the same menu toggles, the same aim gate. The server never knows a
pad was used.

## Reading the pad (`game/controls/gamepad/`)

| File | Role |
| --- | --- |
| `gamepad-snapshot.ts` | `GAMEPAD_BUTTONS` — the W3C standard mapping's 17 buttons in index order, named by position (`south` is A on Xbox, Cross on PlayStation, B on Nintendo). `IGamepadLike` (the part of `Gamepad` read; tests pass plain objects), `hasStandardMapping` (only standard-mapped pads are read: another layout's axis 2 can be a trigger resting at -1), `readGamepadSnapshot` (held buttons, sticks as joystick vectors — y up the stick, clamped to the unit circle —, trigger travel), `pressedButtons`. |
| `gamepad-sticks.ts` | The feel: `GAMEPAD_WALK_DEAD_ZONE`, `gamepadWalkStick` (any push past it walks at full speed — the wire input has no analog speed), `GAMEPAD_LOOK_DEAD_ZONE`, `applyRadialDeadZone` (rescaled past it), `gamepadLookDelta` (curve `GAMEPAD_LOOK_EXPONENT`, `GAMEPAD_LOOK_YAW/PITCH_RADIANS_PER_SECOND`, × the frame's seconds). |
| `gamepad-triggers.ts` | `isTriggerHeld` — press at `GAMEPAD_TRIGGER_PRESS_THRESHOLD`, let go under `GAMEPAD_TRIGGER_RELEASE_THRESHOLD`. |
| `gamepad-active-pad.ts` | `hasDeliberateInput` (a button, a stick past its dead zone, a pulled trigger — never drift), `pickActiveGamepad` (the pad in use while it is used, else the first touched, else the first connected). |
| `gamepad-family.ts` | `gamepadFamilyFromId` (Sony 054c / Nintendo 057e vendor ids or names; anything else gets the Xbox names), `GAMEPAD_BUTTON_LABELS`, `gamepadButtonLabel`. |
| `gamepad-bindings.ts` | The data. `TGamepadCommand`; `GAMEPAD_WORLD_BINDINGS` (press → command), `GAMEPAD_MAP_EDITOR_BINDINGS` (the palette, tools, prefab turn, brush size in place of a few), `GAMEPAD_MENU_BINDINGS` (over any menu: confirm, back, the bumpers' tabs), `GAMEPAD_MENU_CLOSE_BUTTON` (start), `GAMEPAD_DIALOG_BINDINGS` (a dialog's own controls, first: `npcDialog`'s D-pad highlight and confirm), `GAMEPAD_DPAD_BUTTONS`, `GAMEPAD_HELD_BINDINGS` (jump held, crouch toggle, sprint latch, the two triggers). |
| `gamepad-step.ts` | `stepGamepad(previous, snapshot, context, seconds)` — pure, one frame: the movement for the game loop, the look, the commands, the hands' press/release edges. In the world every binding counts (`gamepadWorldCommands`); over the game menu or a dialog the pad works the menu (below) and the right stick scrolls it; with the chat open, nothing. `releasedGamepadState` for a lost focus. |
| `gamepad-commands.ts` | `runGamepadCommand` — one handler per command kind (a missing one is a type error), each calling the code the keys or the touch row call: `toggleMenuDialog` / `openGameMenu` (`game/controls/menu-dialog-toggles.ts`), `closeMenuDialogs` (`stores/menu-dialogs.ts`), `switchHeldAbility` (`game/abilities/switch-held-ability.ts`), `throwHeldItem` (`game/items/throw-held-item.ts`), `chooseHighlightedNpcReply` (`game/npcs/npc-reply.ts`), the stores' own actions. `cycleIndex`. |
| `gamepad-game-actions.ts` | The HUD's `IGameActions` (from `useCombatControls`, outside the canvas) registered for the poll (`useRegisterGamepadGameActions`, in `HeadsUpDisplay`). |
| `useGamepadControls.ts` | The hook, mounted in `game/scene.tsx` inside the canvas: a `useFrame` at `GAMEPAD_FRAME_PRIORITY` (before the input loop, so this frame's push and turn are read the same frame) reads `navigator.getGamepads()`, steps, and carries the frame out — movement into the store, the look into `useCameraOrientationStore.applyMouseLookDelta(yaw, -pitch, mode, 1)` (radians; the frame's seconds capped at 0.1 so a stall cannot spin the view), the hands, the commands — and forgets everything when the pad goes. |
| `useGamepadPageListeners.ts` | The page's side: lets go on blur / hidden, hides the cursor over the canvas while the pad plays, and hands the aim back to the mouse once it moves `MOUSE_TAKEOVER_PIXELS` or clicks. |
| `gamepad-legend.ts` | `gamepadLegend(family, editsMap)` built from the tables (pairs like "LB / RB" as one entry), `formatGamepadLegend`. |
| `gamepad-wording.ts` | `resolveGamepadWording(text, family)` fills `{token}`s with the bound buttons' names (`GAMEPAD_WORDING_TOKENS`, checked against the tutorial's `TUTORIAL_GAMEPAD_TOKENS` at compile time); `gamepadUsePrompt` rewords "Right click…" / "Tap Use…" prompts for the pad's use button. |
| `useActiveGamepadFamily.ts` | The pad's family while it is in use, else null — what the HUD's prompts switch on. |
| `fake-gamepad.ts` | `fakeGamepad` / `fakeSnapshot` for the tests. |

## Working the menus (`game/controls/gamepad/menu/`)

Every in-game menu — the game menu and each menu dialog (inventory, chest,
crafting, skills, map, emotes, players, the map editor's panel) — is worked
by focus, the way a keyboard works it, so a dialog needs nothing of its own
to be played with a pad: its buttons, `role="tab"` tablists and the UI
library's (Radix) checkboxes, sliders and selects are what the pad moves
between and presses. The inventory's and the chest's click-to-move
(`inventory-menu-selection.ts`, `equipment-menu-selection.ts`, the chest's
slot clicks) is how a pad moves items: confirm on a stack picks it up,
confirm on a slot puts it down — no drag.

| File | Role |
| --- | --- |
| `menu-direction.ts` | `heldMenuDirection` (the D-pad, else the left stick's stronger axis past `MENU_STICK_THRESHOLD`), `stepMenuRepeat` (a pulse as it is pushed, then after `MENU_REPEAT_DELAY_SECONDS` every `MENU_REPEAT_INTERVAL_SECONDS`; a direction held as the menu opened — the D-pad press that opened crafting — never repeats). Pure. |
| `spatial-navigation.ts` | `pickSpatialNeighbor(from, candidates, direction)` — the nearest control lying that way, out-of-line ones costing `OFF_AXIS_WEIGHT` × their offset; `pickFirstInReadingOrder`. Pure: rectangles in. |
| `gamepad-menu-step.ts` | `gamepadMenuCommands(pressed, pulse, context)`: start closes it all; a dialog's own bindings first; a pulse is `menu_move`; confirm `menu_activate`, back `menu_back`, the bumpers `menu_tab`; the button that opened the dialog (not a D-pad one: those move) closes it. Pure. |
| `menu-layer.ts` | The layer (an open select's `role="listbox"` the focus is in, else the topmost `[role="dialog"][data-state="open"]`), its targets (enabled, shown, in the tab order — a select's options too —, not a field to type into, not under `[data-gamepad-skip]`), `focusForPad` (focus, scrolled into view), `sendMenuKey` (keydown then keyup, bubbling, so the game's own key state never sees it held). |
| `menu-focus.ts` | The commands on the page. `moveMenuFocus`: in an open list ↑/↓ go to it as arrow keys; a focused slider takes ←/→; otherwise the spatial neighbour, or — with nothing in focus (the chest focuses nothing on open) — the first control in reading order, the dialog's close "X" last. `activateMenuFocus`: a select's trigger or option gets Enter, anything else `.click()`. `backOutOfMenu`: Esc, which Radix closes the innermost layer on (a select's list, then the dialog; the NPC panel listens for it too). `switchMenuTab`: the `role="tablist"`'s next or previous `role="tab"` clicked and focused. `scrollMenu`: the scrolling box round the focus, else the layer's. |
| `useGamepadFocusRing.ts` | Marks the focused control in a menu with `data-gamepad-focus` while the pad plays (whatever moved the focus there); `app/gamepad-focus.css` draws the ring, since focus a pad moved may not count as `:focus-visible`. Mounted by the HUD. |

`hud/GamepadMenuHint.tsx` portals a line of the pad's menu controls (in its
own button names) above the dialogs while one is open and the pad plays
(not over a conversation, whose panel says its own).

`game/stores/useGamepadStore.ts` holds `connected`, `family`, `active` (the
pad is the input in use), `movement` (`IGamepadMovementInput`, written only
when it changes) and `legendSeen`; `useGameLoop` merges
`movementIntentFromGamepad(movement)` with the keys and the touch stick
(`mergeMovementIntents` — the first pushed stick steers).

## The default bindings

| Control | Does | Keys' equivalent |
| --- | --- | --- |
| Left stick | walk along its heading (any push is full speed) | WASD |
| Left stick click | sprint until the stick stops pushing forward (click again to stop) | Shift |
| Right stick | look (curve: fine near the centre) | mouse |
| Right stick click | first / third person | V |
| RT / R2 / ZR | the attack hand: swing, cast, draw (hold) and loose, mine (hold) | left click |
| LT / L2 / ZL | the use hand: place, eat, open, talk, harvest, till, sow | right click |
| A / Cross (south) | jump (held) | Space |
| B / Circle (east) | crouch toggle | Ctrl |
| X / Square (west) | the held weapon's next ability (a map editor: turn the prefab) | R |
| Y / Triangle (north) | inventory (a map editor: the palette) | I (P) |
| LB / RB | the hotbar's neighbours, round the ten slots (a map editor: the tool) | digits |
| D-pad | ← crafting, → skills, ↑ emotes, ↓ throw the held item (a map editor: ↑ ↓ brush size) | B, K, G, Q |
| View / Create / − (back) | the map | M |
| Menu / Options / + (start) | the game menu | Esc |

Over a menu:

| Control | Does | Keys' equivalent |
| --- | --- | --- |
| D-pad / left stick | move the focus that way (repeating while held); a slider's ← → set it; an open select's ↑ ↓ | Tab, arrows |
| Right stick | scroll | wheel |
| A / Cross | press what is in focus (pick up / put down a stack, tick, open a select, pick an option) | Enter, click |
| B / Circle | back out of the innermost layer: a select's list, then the dialog | Esc |
| LB / RB | the previous / next tab (crafting's categories, the skill trees, the map editor's tools) | click |
| Menu / Options / + | close it all | Esc |
| The dialog's own button (Y, View) | close it | I, M |

In a conversation the D-pad moves the highlighted reply and A answers it
(`GAMEPAD_DIALOG_BINDINGS`). The players list (Tab) and the chat (it needs
typing) have no button yet.

## The aim and the HUD

`isAimEngaged()` is `locked || touch || useGamepadStore.active`: with the pad
in use the crosshair, block preview, target hints and the hands work with no
pointer lock. `requestGamePointerLock` does not lock while a pad plays.
`hud/GamepadControlsHint.tsx` shows the legend where the mouse's
"Click to look around" goes, for the first `GAMEPAD_LEGEND_SECONDS` of play
with a pad (`MouseLookHint` hides while the pad is active). Prompts in the
pad's names: the tutorial panel (`describeTutorialStatus` with a
`TutorialWording`), the minimap's "{map} opens the map", the crosshair's
chest / station / NPC / farm hints (`gamepadUsePrompt`), the NPC panel's
highlighted reply and its footer line.

## Not done yet

An on-screen keyboard for the chat (and so whispers), the pages outside the
game (title, lobby, character editor), rumble, a sensitivity / invert
setting, rebinding, and analog walking speed (the wire input is boolean plus
a heading).

## Tests

`game/controls/gamepad/*.test.ts` (snapshot, sticks, family, active pad and
triggers, step, legend, wording, commands), `menu/*.test.ts` (direction and
repeat, spatial neighbours, the menu step; the DOM side is checked in a
browser), `movement-intent.test.ts`,
`menu-dialog-toggles.test.ts`, `stores/useGamepadStore.test.ts`,
`stores/menu-dialogs.test.ts`, `game/npcs/npc-reply.test.ts`,
`hud/tutorial/tutorial-status.test.ts`, and the common package's
`Tutorial.test.ts` (every line naming controls has gamepad wording with
known tokens).

In a browser: a headless Chromium has no pads, so inject one before the page
loads and drive it — `/play-offline` needs no server:

```js
await context.addInitScript(() => {
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 }));
  const pad = { id: "Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)", index: 0,
    connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons, timestamp: 0 };
  window.__setButton = (i, v) => { buttons[i].value = v; buttons[i].pressed = v >= 0.5; };
  window.__setAxes = (axes) => { pad.axes = axes.slice(); };
  Object.defineProperty(Navigator.prototype, "getGamepads", { configurable: true, value: () => [pad, null, null, null] });
});
```

Then read `window.__lorahworldDebug.getGamepad()` (`connected`, `active`,
`family`, `movement`), `getCameraOrientation()`, `getPlayerPositions()`,
`getNpcDialog()`, and `document.activeElement` / `[data-gamepad-focus]` in a
menu. To reach a control by the pad alone, press the D-pad toward it from
the focused element's centre until it is focused. A software renderer draws
a few frames a second and the server's positions lag: hold a button for
~350 ms so a frame sees it, hold a stick for a stretch, let go and wait
before measuring, rather than steering on every read.

## Recipes

- **Rebind a button:** edit `GAMEPAD_WORLD_BINDINGS` (or the held / map editor / dialog tables); the legend, the tutorial's `{token}`s and the prompts follow. Run the legend and step tests.
- **Bind a new action:** a command kind in `TGamepadCommand`, a handler in `gamepad-commands.ts` calling the code the key binding calls (extract it from the key hook if it is inline), a word in `describeGamepadCommand`, a binding.
- **A new menu dialog:** nothing to do for the pad if its controls are buttons, `role="tab"`s in a `role="tablist"`, or the UI library's checkboxes, sliders and selects — and it is a `MENU_DIALOG_STORES` entry. Mark a control the pad should skip with `data-gamepad-skip`. Only a dialog that needs something focus cannot give gets `GAMEPAD_DIALOG_BINDINGS` (see the conversation's highlighted reply).
- **Change the feel:** the dead zones, look rates and curve in `gamepad-sticks.ts`, the trigger thresholds in `gamepad-triggers.ts`.
- **Name a button in HUD text:** `resolveGamepadWording("{token} …", family)` with `useActiveGamepadFamily()`; a new token goes in `GAMEPAD_WORDING_TOKENS` (and, for the tutorial, `TUTORIAL_GAMEPAD_TOKENS` in `@lorahworld/common/Tutorial`).
- **Something new that reads the aim:** gate it on `isAimEngaged()`, never the pointer lock.

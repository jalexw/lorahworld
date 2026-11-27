// gamepad-step.ts
//
// One frame of the gamepad, pure: from what the pad held last frame and
// holds now, and from what owns the screen (the game menu, a menu dialog,
// the chat), what it asks for — the movement it holds for the game loop's
// MovementIntent, how far it turns the view, the commands its presses
// send, and when the two hands go down and come up. In the world every
// binding counts; over the game menu or a dialog the pad works the menu
// (`menu/gamepad-menu-step.ts`); while the chat is open (it has the
// keyboard) nothing does. useGamepadControls reads the pad and carries the
// frame out.

import type { MenuDialogId } from "@/stores/menu-dialogs";
import type { IGamepadMovementInput } from "../movement-intent";
import { pressedButtons, type GamepadButtonName, type IGamepadSnapshot } from "./gamepad-snapshot";
import {
  NO_GAMEPAD_LOOK,
  gamepadLookDelta,
  gamepadMenuScroll,
  gamepadWalkStick,
  type IGamepadLookDelta,
} from "./gamepad-sticks";
import { isTriggerHeld } from "./gamepad-triggers";
import {
  GAMEPAD_HELD_BINDINGS,
  gamepadPressBindings,
  type TGamepadCommand,
} from "./gamepad-bindings";
import {
  IDLE_MENU_REPEAT,
  heldMenuDirection,
  stepMenuRepeat,
  type IMenuRepeatState,
} from "./menu/menu-direction";
import { gamepadMenuCommands } from "./menu/gamepad-menu-step";

/** What owns the screen and the player this frame. */
export interface IGamepadContext {
  gameMenuOpen: boolean;
  /** The menu dialog open, if any (only one opens at a time). */
  openDialog: MenuDialogId | null;
  chatOpen: boolean;
  /** The local player's game mode edits the map (its own bindings). */
  editsMap: boolean;
  /** The local player is dead: the view holds still until the respawn. */
  dead: boolean;
}

/** What the step carries from one frame to the next. */
export interface IGamepadState {
  /** The buttons held last frame: a press is a button held now and not then. */
  held: ReadonlySet<GamepadButtonName>;
  /** The triggers' hands, as their hysteresis holds them. */
  primary: boolean;
  secondary: boolean;
  /** The crouch toggle. */
  crouch: boolean;
  /** The sprint latch: set by the stick's click, gone once the stick stops pushing forward. */
  sprint: boolean;
  /** The direction pointed in a menu, and when it next repeats. */
  menu: IMenuRepeatState;
}

export const INITIAL_GAMEPAD_STATE: IGamepadState = Object.freeze({
  held: new Set<GamepadButtonName>(),
  primary: false,
  secondary: false,
  crouch: false,
  sprint: false,
  menu: IDLE_MENU_REPEAT,
});

export interface IGamepadFrame {
  state: IGamepadState;
  movement: IGamepadMovementInput;
  look: IGamepadLookDelta;
  /** The presses' commands, in button order. */
  commands: TGamepadCommand[];
  /** The attack hand went down or came up this frame. */
  primary: "press" | "release" | null;
  /** The use hand went down this frame (it acts on the press alone). */
  secondary: "press" | null;
}

/** The commands this frame's presses send in the world. */
export function gamepadWorldCommands(
  pressed: readonly GamepadButtonName[],
  editsMap: boolean,
): TGamepadCommand[] {
  const bindings = gamepadPressBindings(editsMap);
  return pressed.flatMap((button) => bindings[button] ?? []);
}

function handEdge(now: boolean, before: boolean): "press" | "release" | null {
  if (now === before) {
    return null;
  }
  return now ? "press" : "release";
}

/** The pad's frame: `snapshot` is what it holds now, `previous` the last frame's state. */
export function stepGamepad(
  previous: IGamepadState,
  snapshot: IGamepadSnapshot,
  context: IGamepadContext,
  deltaSeconds: number,
): IGamepadFrame {
  const pressed: GamepadButtonName[] = pressedButtons(previous.held, snapshot.held);
  const inWorld: boolean =
    !context.gameMenuOpen && !context.chatOpen && context.openDialog === null;
  const pressedInWorld = (button: GamepadButtonName): boolean =>
    inWorld && pressed.includes(button);

  const crouch: boolean = pressedInWorld(GAMEPAD_HELD_BINDINGS.crouch)
    ? !previous.crouch
    : previous.crouch;
  const stick = inWorld ? gamepadWalkStick(snapshot.leftStick) : null;
  // Sprinting only ever goes forward (as the keys' and the touch stick's
  // do); pulling back or letting go ends it, and the click toggles it
  const pushingForward: boolean = stick !== null && stick.y > 0;
  const sprintClicked: boolean = pressedInWorld(GAMEPAD_HELD_BINDINGS.sprint);
  const sprint: boolean = pushingForward && (sprintClicked ? !previous.sprint : previous.sprint);

  const primary: boolean = inWorld && isTriggerHeld(snapshot.rightTrigger, previous.primary);
  const secondary: boolean = inWorld && isTriggerHeld(snapshot.leftTrigger, previous.secondary);

  const inMenu: boolean = !inWorld && !context.chatOpen;
  const menu = stepMenuRepeat(previous.menu, heldMenuDirection(snapshot), inMenu, deltaSeconds);
  const commands: TGamepadCommand[] = inWorld
    ? gamepadWorldCommands(pressed, context.editsMap)
    : inMenu
      ? gamepadMenuCommands(pressed, menu.pulse, context)
      : [];
  // Over a menu the right stick scrolls it (a list with nothing to focus
  // in it can still be read)
  const scroll: number = inMenu ? gamepadMenuScroll(snapshot.rightStick, deltaSeconds) : 0;
  if (scroll !== 0) {
    commands.push({ kind: "menu_scroll", pixels: scroll });
  }

  return {
    state: { held: snapshot.held, primary, secondary, crouch, sprint, menu: menu.state },
    movement: {
      stick,
      jump: inWorld && snapshot.held.has(GAMEPAD_HELD_BINDINGS.jump),
      crouch,
      sprint,
    },
    look:
      inWorld && !context.dead
        ? gamepadLookDelta(snapshot.rightStick, deltaSeconds)
        : NO_GAMEPAD_LOOK,
    commands,
    primary: handEdge(primary, previous.primary),
    secondary: secondary && !previous.secondary ? "press" : null,
  };
}

/**
 * The state to carry on with once the page loses focus (the browser stops
 * reporting the pad, so its releases go unseen): the hands up and the
 * sprint off. The crouch toggle, a deliberate state, stays; so do the
 * buttons last seen held, so one still held on the way back is not taken
 * for a fresh press.
 */
export function releasedGamepadState(previous: IGamepadState): IGamepadState {
  return { ...previous, primary: false, secondary: false, sprint: false };
}

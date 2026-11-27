// gamepad-step.ts
//
// One frame of the gamepad, pure: from what the pad held last frame and
// holds now, and from what owns the screen (the game menu, a menu dialog,
// the chat), what it asks for — the movement it holds for the game loop's
// MovementIntent, how far it turns the view, the commands its presses
// send, and when the two hands go down and come up. In the world every
// binding counts; over the game menu or a dialog only the buttons that
// close it — and a dialog's own controls (a conversation's replies) — do;
// while the chat is open (it has the keyboard) nothing does.
// useGamepadControls reads the pad and carries the frame out.

import type { MenuDialogId } from "@/stores/menu-dialogs";
import type { IGamepadMovementInput } from "../movement-intent";
import { pressedButtons, type GamepadButtonName, type IGamepadSnapshot } from "./gamepad-snapshot";
import {
  NO_GAMEPAD_LOOK,
  gamepadLookDelta,
  gamepadWalkStick,
  type IGamepadLookDelta,
} from "./gamepad-sticks";
import { isTriggerHeld } from "./gamepad-triggers";
import {
  GAMEPAD_BACK_BUTTONS,
  GAMEPAD_DIALOG_BINDINGS,
  GAMEPAD_HELD_BINDINGS,
  gamepadPressBindings,
  type GamepadBindings,
  type TGamepadCommand,
} from "./gamepad-bindings";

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
}

export const INITIAL_GAMEPAD_STATE: IGamepadState = Object.freeze({
  held: new Set<GamepadButtonName>(),
  primary: false,
  secondary: false,
  crouch: false,
  sprint: false,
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

function isBackPress(pressed: readonly GamepadButtonName[]): boolean {
  return pressed.some((button) => GAMEPAD_BACK_BUTTONS.includes(button));
}

/** The commands this frame's presses send, given what owns the screen. */
export function gamepadCommandsForPresses(
  pressed: readonly GamepadButtonName[],
  context: IGamepadContext,
): TGamepadCommand[] {
  if (context.chatOpen) {
    return [];
  }
  if (context.gameMenuOpen) {
    return isBackPress(pressed) ? [{ kind: "close_game_menu" }] : [];
  }
  const bindings: GamepadBindings = gamepadPressBindings(context.editsMap);
  if (context.openDialog !== null) {
    if (isBackPress(pressed)) {
      return [{ kind: "close_dialogs" }];
    }
    // The dialog's own controls, and the button that opened it closes it again
    const openDialog: MenuDialogId = context.openDialog;
    const own: GamepadBindings = GAMEPAD_DIALOG_BINDINGS[openDialog] ?? {};
    return pressed.flatMap((button): TGamepadCommand[] => {
      const ownCommand: TGamepadCommand | undefined = own[button];
      if (ownCommand) {
        return [ownCommand];
      }
      const command: TGamepadCommand | undefined = bindings[button];
      return command?.kind === "toggle_dialog" && command.dialog === openDialog ? [command] : [];
    });
  }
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

  return {
    state: { held: snapshot.held, primary, secondary, crouch, sprint },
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
    commands: gamepadCommandsForPresses(pressed, context),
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

// party-invite-answer.ts
//
// How the local player answers a party invitation, worded for the input
// they play with (pure). At a keyboard, O opens the Players list: the
// invitation card's buttons take a click only once Esc has freed the
// mouse. On a touch screen the card's own buttons answer it. A gamepad
// can't reach the card, so it goes through the game menu's Players.

import type { GamepadFamily } from "@/game/controls/gamepad/gamepad-family";
import { resolveGamepadWording } from "@/game/controls/gamepad/gamepad-wording";

/** The input the local player answers with. */
export type TPartyInviteInput =
  | { kind: "keyboard" }
  | { kind: "touch" }
  | { kind: "gamepad"; family: GamepadFamily };

/**
 * The input in use: a gamepad while one plays (`gamepad`, its family),
 * else the touch controls while they are on, else the keyboard and mouse.
 */
export function partyInviteInput(touch: boolean, gamepad: GamepadFamily | null): TPartyInviteInput {
  if (gamepad !== null) {
    return { kind: "gamepad", family: gamepad };
  }
  return touch ? { kind: "touch" } : { kind: "keyboard" };
}

/** What the invitation's chat line says after its news: how to answer. */
export function describePartyInviteAnswer(input: TPartyInviteInput): string {
  switch (input.kind) {
    case "keyboard":
      return "Press O to answer, or type /party accept.";
    case "touch":
      return "Answer on its card, or type /party accept.";
    case "gamepad":
      return resolveGamepadWording("Press {menu}, then Players, to answer.", input.family);
  }
}

/** The line under the invitation card's buttons where they are out of reach (none on a touch screen). */
export function partyInviteCardHint(input: TPartyInviteInput): string | null {
  switch (input.kind) {
    case "keyboard":
      return "Press O to answer";
    case "touch":
      return null;
    case "gamepad":
      return resolveGamepadWording("{menu}, then Players, to answer", input.family);
  }
}

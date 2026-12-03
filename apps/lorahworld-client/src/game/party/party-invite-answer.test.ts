import { describe, expect, test } from "bun:test";
import {
  describePartyInviteAnswer,
  partyInviteCardHint,
  partyInviteInput,
} from "./party-invite-answer";

describe("answering a party invitation", () => {
  test("the input in use: a gamepad first, then the touch controls", () => {
    expect(partyInviteInput(false, null)).toEqual({ kind: "keyboard" });
    expect(partyInviteInput(true, null)).toEqual({ kind: "touch" });
    expect(partyInviteInput(true, "playstation")).toEqual({ kind: "gamepad", family: "playstation" });
  });

  test("a keyboard is sent to the Players list on O", () => {
    expect(describePartyInviteAnswer({ kind: "keyboard" })).toBe("Press O to answer, or type /party accept.");
    expect(partyInviteCardHint({ kind: "keyboard" })).toBe("Press O to answer");
  });

  test("a touch screen answers on the card itself", () => {
    expect(describePartyInviteAnswer({ kind: "touch" })).toBe("Answer on its card, or type /party accept.");
    expect(partyInviteCardHint({ kind: "touch" })).toBeNull();
  });

  test("a gamepad goes through the game menu, by its own button's name", () => {
    expect(describePartyInviteAnswer({ kind: "gamepad", family: "xbox" })).toBe(
      "Press Menu, then Players, to answer.",
    );
    expect(partyInviteCardHint({ kind: "gamepad", family: "playstation" })).toBe(
      "Options, then Players, to answer",
    );
  });
});

import { describe, expect, test } from "bun:test";
import { fakeSnapshot, type IFakeGamepadInput } from "../fake-gamepad";
import {
  INITIAL_PAGE_GAMEPAD_STATE,
  resumedPageGamepadState,
  stepPageGamepad,
  type IPageGamepadFrame,
  type IPageGamepadState,
} from "./page-gamepad-step";

const FRAME = 1 / 60;

function run(inputs: readonly IFakeGamepadInput[], keyboardOpen: boolean = false): IPageGamepadFrame[] {
  let state: IPageGamepadState = INITIAL_PAGE_GAMEPAD_STATE;
  return inputs.map((input) => {
    const frame = stepPageGamepad(state, fakeSnapshot(input), keyboardOpen, FRAME);
    state = frame.state;
    return frame;
  });
}

describe("stepPageGamepad", () => {
  test("the D-pad and the left stick move the focus, a press at a time", () => {
    expect(run([{ held: ["dpadRight"] }, { held: ["dpadRight"] }, { axes: [0, 1, 0, 0] }]).map((f) => f.commands)).toEqual([
      [{ kind: "menu_move", direction: "right" }],
      [],
      [{ kind: "menu_move", direction: "down" }],
    ]);
  });

  test("confirm, back and the bumpers work the page; start and the triggers do nothing", () => {
    expect(run([{ held: ["south"] }])[0]?.commands).toEqual([{ kind: "menu_activate" }]);
    expect(run([{ held: ["east"] }])[0]?.commands).toEqual([{ kind: "menu_back" }]);
    expect(run([{ held: ["leftBumper"] }])[0]?.commands).toEqual([{ kind: "menu_tab", direction: -1 }]);
    expect(run([{ held: ["start", "north"], rightTrigger: 1 }])[0]?.commands).toEqual([]);
  });

  test("the right stick scrolls up and down and turns a preview side to side", () => {
    const [down] = run([{ axes: [0, 0, 0, 1] }]);
    expect(down?.commands).toHaveLength(1);
    expect(down?.commands[0]).toMatchObject({ kind: "menu_scroll" });
    const [right] = run([{ axes: [0, 0, 1, 0] }]);
    expect(right?.commands).toHaveLength(1);
    expect(right?.commands[0]).toMatchObject({ kind: "preview_spin" });
    expect((right?.commands[0] as { radians: number }).radians).toBeGreaterThan(0);
  });

  test("with the on-screen keyboard open the pad types", () => {
    const frames = run(
      [{ held: ["dpadDown"] }, { held: ["south"] }, { held: ["west", "north", "leftBumper"] }, { held: ["east"] }],
      true,
    );
    expect(frames.map((frame) => frame.commands)).toEqual([
      [{ kind: "keyboard_move", direction: "down" }],
      [{ kind: "keyboard_press" }],
      [{ kind: "keyboard_backspace" }, { kind: "keyboard_space" }, { kind: "keyboard_shift" }],
      [{ kind: "keyboard_close" }],
    ]);
    // and the right stick neither scrolls nor turns under it
    expect(run([{ axes: [0, 0, 1, 1] }], true)[0]?.commands).toEqual([]);
  });

  test("picking the pad up, nothing already held counts as a press", () => {
    const held = fakeSnapshot({ held: ["south"], axes: [0, 1, 0, 0] });
    const resumed: IPageGamepadState = resumedPageGamepadState(held);
    const frame = stepPageGamepad(resumed, held, false, FRAME);
    expect(frame.commands).toEqual([]);
    const after = stepPageGamepad(frame.state, fakeSnapshot({ held: ["south"], axes: [0, 1, 0, 0] }), false, 1);
    expect(after.commands).toEqual([]);
  });
});

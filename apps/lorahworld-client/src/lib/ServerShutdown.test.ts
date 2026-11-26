import { describe, expect, test } from "bun:test";
import {
  describeServerShutdown,
  INITIAL_SERVER_SHUTDOWN_STATE,
  nextServerShutdownState,
  SERVER_DISCONNECT_REASON,
  shouldReconnectAfterShutdown,
  type ServerShutdownEvent,
  type ServerShutdownState,
} from "./ServerShutdown";

function run(...events: ServerShutdownEvent[]): ServerShutdownState {
  return events.reduce(nextServerShutdownState, INITIAL_SERVER_SHUTDOWN_STATE);
}

const announced: ServerShutdownEvent = { type: "announced" };
const serverDisconnect: ServerShutdownEvent = {
  type: "disconnected",
  reason: SERVER_DISCONNECT_REASON,
};

describe("nextServerShutdownState", () => {
  test("an announced shutdown saves, then closes with the progress saved", () => {
    expect(run(announced)).toEqual({ phase: "saving" });
    expect(run(announced, serverDisconnect)).toEqual({
      phase: "closed",
      saved: true,
      announced: true,
    });
  });

  test("a connection that drops mid-save is not counted as saved", () => {
    expect(run(announced, { type: "disconnected", reason: "transport close" })).toEqual({
      phase: "closed",
      saved: false,
      announced: true,
    });
  });

  test("an unannounced disconnect by the server closes, unconfirmed", () => {
    expect(run(serverDisconnect)).toEqual({ phase: "closed", saved: false, announced: false });
  });

  test.each(["transport close", "ping timeout", "io client disconnect"])(
    "a %p while connected is left to Socket.IO",
    (reason) => {
      expect(run({ type: "disconnected", reason })).toEqual({ phase: "connected" });
    },
  );

  test("nothing after the close changes it", () => {
    const closed = run(announced, serverDisconnect);
    expect(nextServerShutdownState(closed, announced)).toBe(closed);
    expect(
      nextServerShutdownState(closed, { type: "disconnected", reason: "io client disconnect" }),
    ).toBe(closed);
  });
});

describe("shouldReconnectAfterShutdown", () => {
  test("only once the server is gone and back online", () => {
    expect(shouldReconnectAfterShutdown(run(announced), "online")).toBe(false);
    const closed = run(announced, serverDisconnect);
    expect(shouldReconnectAfterShutdown(closed, "app_down")).toBe(false);
    expect(shouldReconnectAfterShutdown(closed, "updating")).toBe(false);
    expect(shouldReconnectAfterShutdown(closed, "checking")).toBe(false);
    expect(shouldReconnectAfterShutdown(closed, "online")).toBe(true);
  });
});

describe("describeServerShutdown", () => {
  test("says the progress was saved only when the server confirmed it", () => {
    expect(describeServerShutdown({ phase: "saving" }).description).toContain("Saving");
    expect(
      describeServerShutdown({ phase: "closed", saved: true, announced: true }).description,
    ).toContain("Your progress was saved");
    for (const state of [
      { phase: "closed", saved: false, announced: true },
      { phase: "closed", saved: false, announced: false },
    ] as const) {
      expect(describeServerShutdown(state).description).not.toContain("was saved.");
    }
  });
});

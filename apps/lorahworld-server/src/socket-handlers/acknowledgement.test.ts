import { describe, expect, test } from "bun:test";
import { splitAcknowledgement } from "./acknowledgement";

describe("splitAcknowledgement", () => {
  const ack = (): void => {};

  test("splits a trailing callback off the arguments", () => {
    expect(splitAcknowledgement([0.25, "lorahworld", ack])).toEqual({
      args: [0.25, "lorahworld"],
      ack,
    });
  });

  test("finds the callback wherever a left-off optional argument would be", () => {
    expect(splitAcknowledgement([0.25, ack])).toEqual({ args: [0.25], ack });
    expect(splitAcknowledgement([ack])).toEqual({ args: [], ack });
  });

  test("keeps every argument when no callback was sent", () => {
    expect(splitAcknowledgement([0.25, null])).toEqual({
      args: [0.25, null],
      ack: undefined,
    });
    expect(splitAcknowledgement([])).toEqual({ args: [], ack: undefined });
  });
});

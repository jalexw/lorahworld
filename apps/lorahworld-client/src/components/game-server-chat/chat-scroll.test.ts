import { describe, expect, test } from "bun:test";
import { scrollTopRevealingNewestMessage } from "./chat-scroll";

describe("scrollTopRevealingNewestMessage", () => {
  test("scrolls to the bottom when the newest message fits", () => {
    expect(
      scrollTopRevealingNewestMessage({
        scrollHeight: 1_000,
        clientHeight: 200,
        newestMessageTop: 980,
      }),
    ).toBe(800);
  });

  test("scrolls to the top of a newest message taller than the list", () => {
    expect(
      scrollTopRevealingNewestMessage({
        scrollHeight: 1_000,
        clientHeight: 200,
        newestMessageTop: 300,
      }),
    ).toBe(300);
  });

  test("stays at the top when nothing overflows", () => {
    expect(
      scrollTopRevealingNewestMessage({
        scrollHeight: 150,
        clientHeight: 200,
        newestMessageTop: 120,
      }),
    ).toBe(0);
  });
});

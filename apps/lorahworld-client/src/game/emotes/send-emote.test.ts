import { describe, expect, test } from "bun:test";
import { EMOTE_COOLDOWN_SECONDS } from "@lorahworld/common/Emotes";
import { decideEmoteAttempt, type IEmoteAttemptState } from "./send-emote";

const READY: IEmoteAttemptState = {
  in_world: true,
  dead: false,
  visible: true,
  last_sent_at_ms: null,
  now_ms: 10_000,
};

describe("decideEmoteAttempt", () => {
  test("a living, seen player in a world may emote", () => {
    expect(decideEmoteAttempt(READY)).toBeNull();
  });

  test("not from the lobby, nor dead, nor unseen", () => {
    expect(decideEmoteAttempt({ ...READY, in_world: false })).toBe("not_in_world");
    expect(decideEmoteAttempt({ ...READY, dead: true })).toBe("dead");
    expect(decideEmoteAttempt({ ...READY, visible: false })).toBe("unseen");
  });

  test("the next emote waits out the server's cooldown", () => {
    const cooldown_ms: number = EMOTE_COOLDOWN_SECONDS * 1000;
    expect(decideEmoteAttempt({ ...READY, last_sent_at_ms: READY.now_ms - cooldown_ms + 1 })).toBe(
      "cooldown",
    );
    expect(decideEmoteAttempt({ ...READY, last_sent_at_ms: READY.now_ms - cooldown_ms })).toBeNull();
  });
});

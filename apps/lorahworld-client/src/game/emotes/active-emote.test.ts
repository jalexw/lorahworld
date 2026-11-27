import { afterEach, describe, expect, test } from "bun:test";
import usePlayerEmotesStore from "@/stores/usePlayerEmotesStore";
import { readActiveEmoteClip, readEmoteFacing } from "./active-emote";
import { EMOTE_CLIPS } from "./emote-clips";

const WREN = "22222222-2222-4222-8222-222222222222";
const STILL = { velocity: [0, 0, 0] as const, crouching: false };
/** Every clip loaded, a second and a half long. */
const duration = (): number => 1.5;

afterEach(() => {
  usePlayerEmotesStore.getState().clearEmotes();
});

describe("readEmoteFacing", () => {
  test("is the way an emote is acted out in, while it plays", () => {
    usePlayerEmotesStore.getState().startEmote(WREN, "wave", 2.5, 1_000);
    expect(readEmoteFacing(WREN)).toBe(2.5);
    expect(readEmoteFacing("someone-else")).toBeNull();
  });

  test("is gone once the emote has played out", () => {
    usePlayerEmotesStore.getState().startEmote(WREN, "wave", 2.5, 1_000);
    expect(readActiveEmoteClip(WREN, STILL, duration, null, 1_500)?.clipId).toBe(
      EMOTE_CLIPS.wave.clip,
    );
    expect(readActiveEmoteClip(WREN, STILL, duration, null, 2_600)).toBeNull();
    expect(readEmoteFacing(WREN)).toBeNull();
  });

  test("a new emote brings its own facing", () => {
    usePlayerEmotesStore.getState().startEmote(WREN, "dance", -1, 1_000);
    usePlayerEmotesStore.getState().startEmote(WREN, "bow", 0.5, 2_000);
    expect(readEmoteFacing(WREN)).toBe(0.5);
  });
});

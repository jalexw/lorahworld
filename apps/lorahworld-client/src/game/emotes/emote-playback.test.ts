import { describe, expect, test } from "bun:test";
import { emoteIds } from "@lorahworld/common/Emotes";
import {
  EMOTE_INTERRUPT_HORIZONTAL_SPEED,
  resolveEmotePlayback,
  type IEmoteMotion,
} from "./emote-playback";
import { EMOTE_CLIPS } from "./emote-clips";

const STILL: IEmoteMotion = { velocity: [0, 0, 0], crouching: false };
const WALKING: IEmoteMotion = { velocity: [3, 0, 0], crouching: false };
const DURATIONS: Record<string, number> = { emote_wave: 1.6, emote_dance: 1.6, emote_sit_down: 0.9, emote_sit: 4 };
const duration = (clip_id: string): number | null => DURATIONS[clip_id] ?? null;

describe("emote clips", () => {
  test("every emote has a clip of its own", () => {
    const clips = emoteIds.map((emote_id) => EMOTE_CLIPS[emote_id].clip);
    expect(new Set(clips).size).toBe(emoteIds.length);
  });
});

describe("resolveEmotePlayback", () => {
  test("a one-shot plays its clip from when it started, then is over", () => {
    const entry = { emote_id: "wave" as const, facing_yaw: 0, started_at_ms: 1_000 };
    expect(resolveEmotePlayback(entry, 1_500, STILL, duration)).toEqual({
      kind: "playing",
      clip_id: "emote_wave",
      started_at_ms: 1_000,
    });
    expect(resolveEmotePlayback(entry, 2_600, STILL, duration)).toEqual({ kind: "over" });
  });

  test("a loop plays on and on while the character stands", () => {
    const entry = { emote_id: "dance" as const, facing_yaw: 0, started_at_ms: 0 };
    expect(resolveEmotePlayback(entry, 60_000, STILL, duration)).toMatchObject({
      kind: "playing",
      clip_id: "emote_dance",
    });
  });

  test("an intro plays first, then the loop starts where it ends", () => {
    const entry = { emote_id: "sit" as const, facing_yaw: 0, started_at_ms: 1_000 };
    expect(resolveEmotePlayback(entry, 1_500, STILL, duration)).toEqual({
      kind: "playing",
      clip_id: "emote_sit_down",
      started_at_ms: 1_000,
    });
    expect(resolveEmotePlayback(entry, 10_000, STILL, duration)).toEqual({
      kind: "playing",
      clip_id: "emote_sit",
      started_at_ms: 1_900,
    });
  });

  test("moving off breaks a whole-body emote, but not a wave", () => {
    expect(
      resolveEmotePlayback({ emote_id: "dance", facing_yaw: 0, started_at_ms: 0 }, 100, WALKING, duration),
    ).toEqual({ kind: "over" });
    expect(
      resolveEmotePlayback({ emote_id: "wave", facing_yaw: 0, started_at_ms: 0 }, 100, WALKING, duration),
    ).toMatchObject({ kind: "playing", clip_id: "emote_wave" });
  });

  test("so do a jump, a fall and a crouch — not a shuffle on the spot", () => {
    const dance = { emote_id: "dance" as const, facing_yaw: 0, started_at_ms: 0 };
    expect(resolveEmotePlayback(dance, 100, { velocity: [0, 4, 0], crouching: false }, duration).kind).toBe("over");
    expect(resolveEmotePlayback(dance, 100, { velocity: [0, 0, 0], crouching: true }, duration).kind).toBe("over");
    const shuffle: IEmoteMotion = {
      velocity: [EMOTE_INTERRUPT_HORIZONTAL_SPEED * 0.5, -0.2, 0],
      crouching: false,
    };
    expect(resolveEmotePlayback(dance, 100, shuffle, duration).kind).toBe("playing");
  });

  test("a clip the rig has not loaded is nothing to play", () => {
    expect(
      resolveEmotePlayback({ emote_id: "bow", facing_yaw: 0, started_at_ms: 0 }, 100, STILL, () => null),
    ).toEqual({ kind: "over" });
  });
});

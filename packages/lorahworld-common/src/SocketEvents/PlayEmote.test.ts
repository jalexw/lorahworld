import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { createPlayEmoteRequestSchema } from "./PlayEmoteRequest";
import { createAnnouncePlayerEmotedEventSchema } from "./AnnouncePlayerEmotedEvent";

const UID = "11111111-1111-4111-8111-111111111111";
const requestSchema = createPlayEmoteRequestSchema(z);
const eventSchema = createAnnouncePlayerEmotedEventSchema(z);

function request(facing_yaw: unknown): unknown {
  return { type: "playEmote", uid: UID, emote_id: "wave", facing_yaw, timestamp: 1 };
}

function event(facing_yaw: unknown): unknown {
  return {
    type: "playerEmoted",
    world: "lorahworld",
    uid: UID,
    emote_id: "wave",
    facing_yaw,
    server_tick: 10,
  };
}

describe("playEmote request", () => {
  test("carries the facing to act the emote out in, any finite heading", () => {
    for (const yaw of [0, 1.25, -Math.PI, 7, -40]) {
      expect(requestSchema.safeParse(request(yaw)).success).toBe(true);
    }
  });

  test("is refused without a usable facing", () => {
    const { facing_yaw: _dropped, ...withoutFacing } = request(0) as Record<string, unknown>;
    expect(requestSchema.safeParse(withoutFacing).success).toBe(false);
    for (const yaw of [Number.NaN, Number.POSITIVE_INFINITY, "north", null]) {
      expect(requestSchema.safeParse(request(yaw)).success).toBe(false);
    }
  });
});

describe("playerEmoted event", () => {
  test("announces the facing wrapped to [-π, π]", () => {
    for (const yaw of [0, Math.PI, -Math.PI, 2.5]) {
      expect(eventSchema.safeParse(event(yaw)).success).toBe(true);
    }
    for (const yaw of [Math.PI + 0.01, -4, Number.NaN]) {
      expect(eventSchema.safeParse(event(yaw)).success).toBe(false);
    }
    const { facing_yaw: _dropped, ...withoutFacing } = event(0) as Record<string, unknown>;
    expect(eventSchema.safeParse(withoutFacing).success).toBe(false);
  });
});

import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  createSwapWorldRequestSchema,
  createSwapWorldResponseSchema,
} from "./SwapWorldRequest";
import { createAnnounceWorldSwappedEventSchema } from "./AnnounceWorldSwappedEvent";
import { createAnnounceWorldJoinedEventSchema } from "./AnnounceWorldJoinedEvent";
import { createPlaceBlockRequestSchema } from "./PlaceBlockRequest";

const swapWorldRequestSchema = createSwapWorldRequestSchema(z);
const swapWorldResponseSchema = createSwapWorldResponseSchema(z);
const announceWorldSwappedEventSchema = createAnnounceWorldSwappedEventSchema(z);
const announceWorldJoinedEventSchema = createAnnounceWorldJoinedEventSchema(z);
const placeBlockRequestSchema = createPlaceBlockRequestSchema(z);

describe("swapWorld request schema", () => {
  test("accepts a world id, with and without create", () => {
    expect(
      swapWorldRequestSchema.safeParse({ world: "far_realm" }).success,
    ).toBe(true);
    expect(
      swapWorldRequestSchema.safeParse({ world: "far_realm", create: true })
        .success,
    ).toBe(true);
    expect(
      swapWorldRequestSchema.safeParse({ world: "far_realm", create: false })
        .success,
    ).toBe(true);
  });

  test("rejects an empty or non-string world id", () => {
    expect(swapWorldRequestSchema.safeParse({ world: "" }).success).toBe(false);
    expect(swapWorldRequestSchema.safeParse({ world: 5 }).success).toBe(false);
  });

  test("rejects a world id over the length limit", () => {
    expect(
      swapWorldRequestSchema.safeParse({ world: "x".repeat(64) }).success,
    ).toBe(false);
  });

  test("rejects unknown keys and a non-boolean create", () => {
    expect(
      swapWorldRequestSchema.safeParse({ world: "far_realm", extra: 1 })
        .success,
    ).toBe(false);
    expect(
      swapWorldRequestSchema.safeParse({ world: "far_realm", create: "yes" })
        .success,
    ).toBe(false);
  });
});

describe("swapWorld response schema", () => {
  test("accepts a successful swap", () => {
    expect(
      swapWorldResponseSchema.safeParse({
        ok: true,
        world: "far_realm",
        created: false,
      }).success,
    ).toBe(true);
  });

  test("accepts a refusal with a reason", () => {
    expect(
      swapWorldResponseSchema.safeParse({
        ok: false,
        reason: "Only admins can swap worlds.",
      }).success,
    ).toBe(true);
  });

  test("rejects a success missing the created flag", () => {
    expect(
      swapWorldResponseSchema.safeParse({ ok: true, world: "far_realm" })
        .success,
    ).toBe(false);
  });
});

describe("worldSwapped event schema", () => {
  test("accepts a swap announcement", () => {
    expect(
      announceWorldSwappedEventSchema.safeParse({
        type: "worldSwapped",
        world: "far_realm",
        from_world: "lorahworld",
        reason: "You stepped through a portal to world 'far_realm'.",
      }).success,
    ).toBe(true);
  });

  test("rejects a missing source world or empty reason", () => {
    expect(
      announceWorldSwappedEventSchema.safeParse({
        type: "worldSwapped",
        world: "far_realm",
        reason: "moved",
      }).success,
    ).toBe(false);
    expect(
      announceWorldSwappedEventSchema.safeParse({
        type: "worldSwapped",
        world: "far_realm",
        from_world: "lorahworld",
        reason: "",
      }).success,
    ).toBe(false);
  });
});

describe("worldJoined event schema", () => {
  test("accepts the world the socket was placed into", () => {
    expect(
      announceWorldJoinedEventSchema.safeParse({
        type: "worldJoined",
        world: "far_realm",
      }).success,
    ).toBe(true);
  });

  test("rejects a missing or empty world id and unknown keys", () => {
    expect(
      announceWorldJoinedEventSchema.safeParse({ type: "worldJoined" }).success,
    ).toBe(false);
    expect(
      announceWorldJoinedEventSchema.safeParse({ type: "worldJoined", world: "" })
        .success,
    ).toBe(false);
    expect(
      announceWorldJoinedEventSchema.safeParse({
        type: "worldJoined",
        world: "far_realm",
        from_world: "lorahworld",
      }).success,
    ).toBe(false);
  });
});

describe("placeBlock portal destination refinement", () => {
  const base = {
    type: "placeBlock",
    uid: "11111111-1111-4111-8111-111111111111",
    position: [1, 0, 1],
    inventory_slot: 0,
    timestamp: 1,
  };

  test("a PORTAL placement must name its destination world", () => {
    expect(
      placeBlockRequestSchema.safeParse({
        ...base,
        block_type: "PORTAL",
        portal_destination: "far_realm",
      }).success,
    ).toBe(true);
    expect(
      placeBlockRequestSchema.safeParse({ ...base, block_type: "PORTAL" })
        .success,
    ).toBe(false);
  });

  test("only PORTAL placements may name a destination world", () => {
    expect(
      placeBlockRequestSchema.safeParse({ ...base, block_type: "STONE" })
        .success,
    ).toBe(true);
    expect(
      placeBlockRequestSchema.safeParse({
        ...base,
        block_type: "STONE",
        portal_destination: "far_realm",
      }).success,
    ).toBe(false);
  });
});

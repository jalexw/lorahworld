import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  createDeleteWorldRequestSchema,
  createDeleteWorldResponseSchema,
} from "./DeleteWorldRequest";
import { createAnnounceWorldDeletedEventSchema } from "./AnnounceWorldDeletedEvent";

const deleteWorldRequestSchema = createDeleteWorldRequestSchema(z);
const deleteWorldResponseSchema = createDeleteWorldResponseSchema(z);
const announceWorldDeletedEventSchema = createAnnounceWorldDeletedEventSchema(z);

describe("deleteWorld request schema", () => {
  test("accepts a world id", () => {
    const parsed = deleteWorldRequestSchema.safeParse({ world: "lorahworld" });
    expect(parsed.success).toBe(true);
  });

  test("rejects an empty world id", () => {
    const parsed = deleteWorldRequestSchema.safeParse({ world: "" });
    expect(parsed.success).toBe(false);
  });

  test("rejects a non-string world id", () => {
    const parsed = deleteWorldRequestSchema.safeParse({ world: 5 });
    expect(parsed.success).toBe(false);
  });

  test("rejects unknown keys", () => {
    const parsed = deleteWorldRequestSchema.safeParse({
      world: "lorahworld",
      extra: true,
    });
    expect(parsed.success).toBe(false);
  });
});

describe("deleteWorld response schema", () => {
  test("accepts a successful deletion", () => {
    const parsed = deleteWorldResponseSchema.safeParse({
      ok: true,
      world: "old_world",
      kicked_players: 2,
      world_regenerated: false,
    });
    expect(parsed.success).toBe(true);
  });

  test("accepts a default-world deletion that regenerated the world", () => {
    const parsed = deleteWorldResponseSchema.safeParse({
      ok: true,
      world: "lorahworld",
      kicked_players: 0,
      world_regenerated: true,
    });
    expect(parsed.success).toBe(true);
  });

  test("accepts a refusal with a reason", () => {
    const parsed = deleteWorldResponseSchema.safeParse({
      ok: false,
      reason: "Only admins can delete worlds.",
    });
    expect(parsed.success).toBe(true);
  });

  test("rejects a refusal without a reason", () => {
    const parsed = deleteWorldResponseSchema.safeParse({ ok: false });
    expect(parsed.success).toBe(false);
  });

  test("rejects a negative kicked player count", () => {
    const parsed = deleteWorldResponseSchema.safeParse({
      ok: true,
      world: "lorahworld",
      kicked_players: -1,
      world_regenerated: false,
    });
    expect(parsed.success).toBe(false);
  });

  test("rejects a success without the regeneration flag", () => {
    const parsed = deleteWorldResponseSchema.safeParse({
      ok: true,
      world: "lorahworld",
      kicked_players: 0,
    });
    expect(parsed.success).toBe(false);
  });
});

describe("worldDeleted event schema", () => {
  test("accepts a kick announcement sending the player to the lobby", () => {
    const parsed = announceWorldDeletedEventSchema.safeParse({
      type: "worldDeleted",
      world: "old_world",
      reason: "This world has been deleted by an admin.",
      destination: { kind: "lobby" },
    });
    expect(parsed.success).toBe(true);
  });

  test("accepts a kick announcement sending the player into another world", () => {
    const parsed = announceWorldDeletedEventSchema.safeParse({
      type: "worldDeleted",
      world: "lorahworld",
      reason: "This world has been deleted by an admin.",
      destination: { kind: "world", world: "lorahworld" },
    });
    expect(parsed.success).toBe(true);
  });

  test("rejects an announcement without a destination", () => {
    const parsed = announceWorldDeletedEventSchema.safeParse({
      type: "worldDeleted",
      world: "old_world",
      reason: "This world has been deleted by an admin.",
    });
    expect(parsed.success).toBe(false);
  });

  test("rejects a world destination without a world id", () => {
    const parsed = announceWorldDeletedEventSchema.safeParse({
      type: "worldDeleted",
      world: "old_world",
      reason: "This world has been deleted by an admin.",
      destination: { kind: "world" },
    });
    expect(parsed.success).toBe(false);
  });

  test("rejects an unknown destination kind", () => {
    const parsed = announceWorldDeletedEventSchema.safeParse({
      type: "worldDeleted",
      world: "old_world",
      reason: "This world has been deleted by an admin.",
      destination: { kind: "respawn" },
    });
    expect(parsed.success).toBe(false);
  });

  test("rejects an announcement without a reason", () => {
    const parsed = announceWorldDeletedEventSchema.safeParse({
      type: "worldDeleted",
      world: "old_world",
      reason: "",
      destination: { kind: "lobby" },
    });
    expect(parsed.success).toBe(false);
  });
});

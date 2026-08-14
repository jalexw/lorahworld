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
  test("accepts a kick announcement", () => {
    const parsed = announceWorldDeletedEventSchema.safeParse({
      type: "worldDeleted",
      world: "old_world",
      reason: "This world has been deleted by an admin.",
    });
    expect(parsed.success).toBe(true);
  });

  test("rejects an announcement without a reason", () => {
    const parsed = announceWorldDeletedEventSchema.safeParse({
      type: "worldDeleted",
      world: "old_world",
      reason: "",
    });
    expect(parsed.success).toBe(false);
  });
});

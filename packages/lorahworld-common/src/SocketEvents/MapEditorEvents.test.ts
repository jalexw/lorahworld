import { describe, expect, it } from "bun:test";
import { z } from "zod";
import { createWorldBlock } from "@/Blocks/Block";
import { createHeightfieldTerrain } from "@/Terrain";
import {
  createAnnounceMapEditedEventSchema,
  packMapEditedEvent,
  packedMapEditedEventTransferables,
  unpackMapEditedEvent,
  type AnnounceMapEditedEvent,
} from "./AnnounceMapEditedEvent";
import { createPlacePrefabRequestSchema } from "./PlacePrefabRequest";
import { createEditTerrainRequestSchema } from "./EditTerrainRequest";

const event: AnnounceMapEditedEvent = {
  type: "mapEdited",
  world: "lorahworld",
  by_uid: "11111111-1111-4111-8111-111111111111",
  broken: [
    [1, 2, 3],
    [-40, 0, 7],
  ],
  placed: [
    createWorldBlock("OAK_PLANKS", [0, 0, 0]),
    createWorldBlock("STONE_STAIRS", [1, 1, 0], { facing: "west" }),
    createWorldBlock("CHEST", [2, 1, 0]),
  ],
  terrain: [
    createHeightfieldTerrain({
      id: crypto.randomUUID(),
      terrain_type: "GRASS",
      origin_x: -10,
      origin_z: 0,
      width: 10,
      length: 10,
      heightAt: (x, z) => (x + z) * 0.25,
    }),
  ],
  terrain_chunks: [[-1, 0]],
  server_tick: 12,
  server_timestamp: 1234,
};

describe("the mapEdited event", () => {
  it("unpacks to exactly the event packed", () => {
    expect(createAnnounceMapEditedEventSchema(z).safeParse(event).success).toBeTrue();
    const packed = packMapEditedEvent(event);
    expect(packed.type).toBe("mapEditedPacked");
    expect(packed.broken).toBeInstanceOf(Int32Array);
    expect(packedMapEditedEventTransferables(packed)).toContain(packed.broken.buffer);
    expect(unpackMapEditedEvent(packed)).toEqual(event);
  });

  it("unpacks an edit with nothing broken, placed or reshaped", () => {
    const empty: AnnounceMapEditedEvent = { ...event, broken: [], placed: [], terrain: [], terrain_chunks: [] };
    expect(unpackMapEditedEvent(packMapEditedEvent(empty))).toEqual(empty);
  });
});

describe("the map editor's requests", () => {
  it("take a prefab, an anchor cell, a quarter-turn rotation and a seed", () => {
    const schema = createPlacePrefabRequestSchema(z);
    expect(schema.safeParse({ prefab_id: "cottage", anchor: [1, 2, 3], rotation: 3, seed: 0xffff_ffff }).success).toBeTrue();
    expect(schema.safeParse({ prefab_id: "cottage", anchor: [1, 2, 3], rotation: 4, seed: 0 }).success).toBeFalse();
    expect(schema.safeParse({ prefab_id: "palace", anchor: [1, 2, 3], rotation: 0, seed: 0 }).success).toBeFalse();
    expect(schema.safeParse({ prefab_id: "cottage", anchor: [1.5, 2, 3], rotation: 0, seed: 0 }).success).toBeFalse();
  });

  it("take a brush tool, a point, a radius within bounds and an optional level", () => {
    const schema = createEditTerrainRequestSchema(z);
    expect(schema.safeParse({ tool: "flatten", center: [1.5, -2], radius: 8, level: 3.25 }).success).toBeTrue();
    expect(schema.safeParse({ tool: "raise", center: [0, 0], radius: 9 }).success).toBeFalse();
    expect(schema.safeParse({ tool: "dig", center: [0, 0], radius: 2 }).success).toBeFalse();
    expect(schema.safeParse({ tool: "raise", center: [Number.NaN, 0], radius: 2 }).success).toBeFalse();
  });
});

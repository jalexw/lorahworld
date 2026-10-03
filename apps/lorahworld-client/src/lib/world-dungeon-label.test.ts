import { describe, expect, test } from "bun:test";
import { resolveDungeonLayout } from "@lorahworld/common/Dungeons";
import { hashStringToSeed } from "@lorahworld/common/ChunkTerrainGenerator";
import { describeWorldDungeon } from "./world-dungeon-label";

describe("describeWorldDungeon", () => {
  test("names the dungeon with its progress, or that it is cleared", () => {
    const world_id = "dungeon-abcdefghijkl";
    const total = resolveDungeonLayout("catacombs", hashStringToSeed(world_id)).monsters.length;
    const dungeon = {
      dungeon_type_id: "catacombs" as const,
      return_world_id: "lorahworld",
      return_position: null,
      slain_spawn_ids: [0, 1],
      cleared: false,
    };
    expect(describeWorldDungeon(world_id, dungeon)).toEqual({
      label: `The Catacombs: 2 / ${total} slain`,
      description: "A dungeon behind a rift in world 'lorahworld'; its way out leads back there.",
      cleared: false,
    });
    expect(describeWorldDungeon(world_id, { ...dungeon, cleared: true }).label).toBe(
      "The Catacombs: cleared",
    );
  });

  test("names the boss still standing in a dungeon that only asks for him", () => {
    const world_id = "dungeon-castlecastle";
    const total = resolveDungeonLayout("demon_castle", hashStringToSeed(world_id)).monsters.length;
    expect(
      describeWorldDungeon(world_id, {
        dungeon_type_id: "demon_castle",
        return_world_id: "lorahworld",
        return_position: null,
        slain_spawn_ids: [1, 2, 3],
        cleared: false,
      }).label,
    ).toBe(`The Demon King's Castle: the Demon King stands (3 / ${total} slain)`);
  });
});

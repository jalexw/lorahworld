import { describe, expect, test } from "bun:test";
import { hasLineOfSight } from "./mob-sight";
import {
  DUNGEON_TEST_PLAYER,
  flatOverworldBuilder,
} from "@/tests/dungeon-test-world";
import MockServerConfig from "@/tests/MockServerConfig";
import { createWorldBlock } from "@/Blocks/Block";
import { setWorldBlock } from "@/Blocks/WorldBlockData";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { createSpawnedMob } from "./create-spawned-mob";

describe("hasLineOfSight", () => {
  const flat = () => 0;
  const wallAtZ3 = (_x: number, z: number) => (z >= 3 && z < 4 ? 4 : 0);

  test("sees across open ground, not through a wall taller than the line", () => {
    expect(hasLineOfSight(flat, [0.5, 0.5, 0.5], [0.5, 1, 8.5])).toBe(true);
    expect(hasLineOfSight(wallAtZ3, [0.5, 0.5, 0.5], [0.5, 1, 8.5])).toBe(false);
    // ...but over a wall lower than the line
    expect(hasLineOfSight(wallAtZ3, [0.5, 6, 0.5], [0.5, 6, 8.5])).toBe(true);
  });
});

describe("monsters noticing players", () => {
  function scene(opts: { wall: boolean; dungeon: boolean }) {
    const builder = flatOverworldBuilder({ dungeon_portals: "disabled" });
    const state = builder.exportState();
    if (opts.dungeon) {
      state.dungeon = {
        dungeon_type_id: "old_crypt",
        return_world_id: "lorahworld",
        return_position: null,
        slain_spawn_ids: [],
        cleared: false,
        posted_spawn_ids: [],
      };
    }
    if (opts.wall) {
      for (let x = -4; x <= 4; x++) {
        for (let y = 0; y < 4; y++) {
          setWorldBlock(state.blocks, createWorldBlock("DUNGEON_WALL", [x, y, 3]), MockServerConfig.chunk_size);
        }
      }
    }
    const slime = createSpawnedMob({
      definition: getMobTypeDefinition("slime"),
      position: [0.5, 0, 7.5],
      facing_yaw: 0,
      server_tick: state.server_tick,
    });
    state.mobs[slime.mob_id] = slime;
    builder.updateMobs();
    return state.mobs[slime.mob_id]!;
  }

  test("in a dungeon, a monster behind a wall does not see the player; in the open it does", () => {
    expect(scene({ wall: true, dungeon: true }).target_uid).toBeUndefined();
    expect(scene({ wall: false, dungeon: true }).target_uid).toBe(DUNGEON_TEST_PLAYER);
  });

  test("outside dungeons, being inside the aggro radius is still enough", () => {
    expect(scene({ wall: true, dungeon: false }).target_uid).toBe(DUNGEON_TEST_PLAYER);
  });
});

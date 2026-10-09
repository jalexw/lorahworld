// castle-garrison.test.ts
//
// The Demon King's castle keeps its monsters in: one lured out (onto the
// shore, over the drawbridge) walks back in through the gate to its post
// once it is after nobody, the ones wandering about never step outside the
// walls, and the drawbridge's railing keeps any that cross it out of the
// moat.

import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import { dungeonBuilder } from "@/tests/dungeon-test-world";
import { getMobTypeDefinition, type MobTypeId } from "@/Combat/MobType";
import { worldCollisionForGameState } from "@/GameState/ground-sampler";
import { createSpawnedMob } from "@/GameState/simulation/create-spawned-mob";
import { mobStandingHeight, moveAlongTerrain } from "@/GameState/simulation/mob-movement";
import { dungeonLayoutForState } from "@/GameState/simulation/dungeon/advance-dungeon";
import {
  DUNGEON_FLOOR_Y,
  dungeonTileCentre,
  isTileInDungeonArea,
  worldCellToDungeonTile,
  type DungeonTile,
} from "../DungeonLayout";
import { dungeonHomeField, homeFieldAt, isDungeonTileWalkable, UNREACHABLE } from "../dungeon-navigation";
import { CASTLE_DRAWBRIDGE_WIDTH } from "./castle-furnishings";

function castleWorld() {
  const builder = dungeonBuilder({ dungeon_type_id: "demon_castle", join: false, stream_radius: 7 });
  const state = builder.exportState();
  const layout = dungeonLayoutForState(state)!;
  return { builder, state, layout, area: layout.monster_area! };
}

const tileOf = (position: readonly [number, number, number]): DungeonTile =>
  worldCellToDungeonTile(Math.floor(position[0]), Math.floor(position[2]));

/** Post a monster at its roster tile, then stand it somewhere else. */
function postAt(
  state: ReturnType<typeof castleWorld>["state"],
  mob_type_id: MobTypeId,
  home: DungeonTile,
  at: DungeonTile,
) {
  const mob = {
    ...createSpawnedMob({
      definition: getMobTypeDefinition(mob_type_id),
      position: dungeonTileCentre(at),
      facing_yaw: 0,
      server_tick: state.server_tick,
    }),
    home_position: dungeonTileCentre(home),
  };
  state.mobs[mob.mob_id] = mob;
  return mob.mob_id;
}

describe("the Demon King's castle's garrison", () => {
  test("its ways home run round the walls: through the gate and over the drawbridge, never into the moat, a railing or a stair", () => {
    const { layout } = castleWorld();
    const guard = layout.monsters.find((monster) => !monster.boss)!;
    const field = dungeonHomeField(layout, guard.tile);
    for (const tile of layout.entry) {
      expect(homeFieldAt(layout, field, tile[0], tile[1])).toBeGreaterThan(0);
    }
    for (const block of layout.features!.blocks) {
      if (block.block_type === "DRAWBRIDGE_RAILING" || block.block_type === "CASTLE_STAIRS") {
        expect(isDungeonTileWalkable(layout, block.tile[0], block.tile[1])).toBe(false);
      }
    }
    // Every monster's post is reached from the shore
    for (const monster of layout.monsters) {
      const home = dungeonHomeField(layout, monster.tile);
      expect(homeFieldAt(layout, home, layout.entry[0]![0], layout.entry[0]![1])).not.toBe(UNREACHABLE);
    }
  });

  test("monsters lured out onto the shore walk back in through the gate to their posts once they are after nobody", () => {
    const { builder, state, layout, area } = castleWorld();
    const ids = layout.monsters.slice(0, 12).map((monster, index) =>
      postAt(state, monster.mob_type_id, monster.tile, layout.entry[index % layout.entry.length]!),
    );
    for (let tick = 0; tick < 40 * 60; tick++) {
      builder.updateMobs();
      state.server_tick += 1;
    }
    for (const id of ids) {
      const mob = state.mobs[id]!;
      const [col, row] = tileOf(mob.position);
      expect({ id, inside: isTileInDungeonArea(area, col, row) }).toEqual({ id, inside: true });
      expect(mob.position[1]).toBe(DUNGEON_FLOOR_Y);
    }
  });

  test("monsters wandering about never step outside the walls", () => {
    const { builder, state, layout, area } = castleWorld();
    for (const monster of layout.monsters) {
      postAt(state, monster.mob_type_id, monster.tile, monster.tile);
    }
    for (let tick = 0; tick < 40 * 90; tick++) {
      builder.updateMobs();
      state.server_tick += 1;
      for (const mob of Object.values(state.mobs)) {
        const [col, row] = tileOf(mob.position);
        if (!isTileInDungeonArea(area, col, row)) {
          throw new Error(`${mob.mob_type_id} wandered out to ${mob.position} on tick ${tick}`);
        }
      }
    }
  });

  test("the drawbridge's railing keeps a monster charging diagonally across it out of the moat", () => {
    const { state, layout } = castleWorld();
    const world = worldCollisionForGameState(state, MockServerConfig.chunk_size);
    const knight = mobStandingHeight(getMobTypeDefinition("dread_knight"));
    const bridge = layout.features!.blocks.filter((block) => block.block_type === "DRAWBRIDGE");
    // The middle of the deck, its first row: the whole crossing still ahead
    const cols = bridge.map((block) => block.tile[0]);
    const rows = bridge.map((block) => block.tile[1]);
    const middle: DungeonTile = [(Math.min(...cols) + Math.max(...cols)) / 2, Math.min(...rows)];
    for (const dx of [-1, 1]) {
      let position = dungeonTileCentre(middle);
      // Charging across it at a slant until it is over the moat's far edge
      while (position[2] < Math.max(...rows) + 1) {
        position = moveAlongTerrain(position, dx * 0.1, 0.05, world, knight);
        expect(position[1]).toBe(DUNGEON_FLOOR_Y);
        expect(Math.abs(position[0] - (middle[0] + 0.5))).toBeLessThan(CASTLE_DRAWBRIDGE_WIDTH / 2 - 0.5);
      }
    }
  });
});

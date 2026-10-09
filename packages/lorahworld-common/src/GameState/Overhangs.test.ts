// Overhangs.test.ts
//
// What moves through the world without a player's body — mobs, projectiles,
// dropped items, a monster's line of sight — goes under an overhang rather
// than treating it as a pillar from the ground up: here a gate through a
// wall, its opening three blocks high under a lintel carrying a walk.

import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { DUNGEON_TEST_PLAYER, flatOverworldBuilder } from "@/tests/dungeon-test-world";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { setWorldBlock } from "@/Blocks/WorldBlockData";
import { getMobTypeDefinition } from "@/Combat/MobType";
import type { ILorahworldServerGameState } from "./game-state-schema";
import { worldCollisionForGameState, groundSamplerForGameState } from "./ground-sampler";
import { createSpawnedMob } from "./simulation/create-spawned-mob";
import { moveAlongTerrain } from "./simulation/mob-movement";
import { hasLineOfSight } from "./simulation/mob-sight";
import { spawnDroppedItem } from "./simulation/dropped-items";

/** The wall's cells, z = 5 from x = -6 to 6, six high; the gate's three columns open below y = 3. */
function wallCells(): BlockCellPosition[] {
  const cells: BlockCellPosition[] = [];
  for (let x = -6; x <= 6; x++) {
    for (let y = 0; y < 6; y++) {
      if (Math.abs(x) <= 1 && y < 3) continue;
      cells.push([x, y, 5]);
    }
  }
  return cells;
}

function gateScene() {
  const builder = flatOverworldBuilder({ dungeon_portals: "disabled" });
  const state: ILorahworldServerGameState = builder.exportState();
  for (const cell of wallCells()) {
    setWorldBlock(state.blocks, createWorldBlock("DUNGEON_WALL", cell), MockServerConfig.chunk_size);
  }
  return { builder, state, world: worldCollisionForGameState(state, MockServerConfig.chunk_size) };
}

/** Walk a point-mob of `height` north (-z) from z = 9.5 at x for `steps` steps. */
function walkNorth(world: Parameters<typeof moveAlongTerrain>[3], x: number, height: number, steps = 60) {
  let position: [number, number, number] = [x, 0, 9.5];
  for (let i = 0; i < steps; i++) {
    position = moveAlongTerrain(position, 0, -0.2, world, height);
  }
  return position;
}

describe("a gate under a lintel", () => {
  test("mobs walk through it, along the floor; the wall beside it, and a mob too tall, stop them", () => {
    const { world, state } = gateScene();
    const through = walkNorth(world, 0.5, 2);
    expect(through[2]).toBeLessThan(2);
    expect(through[1]).toBe(0);
    expect(walkNorth(world, 4.5, 2)[2]).toBeGreaterThan(6);
    expect(walkNorth(world, 0.5, 3.5)[2]).toBeGreaterThan(6);
    // The heightfield alone would have walled the gate off
    expect(walkNorth(groundSamplerForGameState(state, MockServerConfig.chunk_size), 0.5, 0)[2]).toBeGreaterThan(6);
  });

  test("a monster sees through it, but not through the wall", () => {
    const { world } = gateScene();
    expect(hasLineOfSight(world, [0.5, 1.5, 9.5], [0.5, 1, 0.5])).toBe(true);
    expect(hasLineOfSight(world, [4.5, 1.5, 9.5], [4.5, 1, 0.5])).toBe(false);
  });

  test("a wizard's fireball flies through it and strikes the player beyond", () => {
    const { builder, state } = gateScene();
    const definition = getMobTypeDefinition("evil_wizard");
    const wizard = createSpawnedMob({
      definition,
      position: [0.5, 0, 9.5],
      facing_yaw: Math.PI,
      server_tick: state.server_tick,
    });
    state.mobs[wizard.mob_id] = wizard;
    const health: number = state.player_states[DUNGEON_TEST_PLAYER]!.health;
    for (let tick = 0; tick < 120 && state.player_states[DUNGEON_TEST_PLAYER]!.health === health; tick++) {
      builder.updateMobs();
      builder.updateProjectiles();
      state.server_tick += 1;
    }
    expect(state.player_states[DUNGEON_TEST_PLAYER]!.health).toBeLessThan(health);
  });

  test("an item dropped in it lands on the floor of the gate, not on the walk above", () => {
    const { builder, state } = gateScene();
    const drop = spawnDroppedItem(
      { state, config: MockServerConfig, logger, livingPlayers: [], log: () => {} },
      { item_type_id: "arrow", quantity: 1, position: [0.5, 2, 5.5], velocity: [0, 0, 0], origin: "loot" },
    );
    for (let tick = 0; tick < 40; tick++) {
      builder.updateDroppedItems();
      state.server_tick += 1;
    }
    expect(state.dropped_items[drop.dropped_item_id]!.position[1]).toBe(0);
    expect(state.dropped_items[drop.dropped_item_id]!.resting).toBe(true);
  });

  test("an item thrown at the wall stops against it rather than climbing on top", () => {
    const { builder, state } = gateScene();
    const drop = spawnDroppedItem(
      { state, config: MockServerConfig, logger, livingPlayers: [], log: () => {} },
      { item_type_id: "arrow", quantity: 1, position: [4.5, 0.5, 8.5], velocity: [0, 1, -8], origin: "thrown" },
    );
    for (let tick = 0; tick < 80; tick++) {
      builder.updateDroppedItems();
      state.server_tick += 1;
    }
    const [, y, z] = state.dropped_items[drop.dropped_item_id]!.position;
    expect(y).toBe(0);
    expect(z).toBeGreaterThan(6);
  });
});

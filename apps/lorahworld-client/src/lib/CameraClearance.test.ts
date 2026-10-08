import { describe, expect, test } from "bun:test";
import {
  dungeonTileGround,
  dungeonWallColumnAt,
  getDungeonTypeDefinition,
  isDungeonWallTile,
  listDungeonTypeDefinitions,
  resolveDungeonLayout,
  worldCellToDungeonTile,
  type DungeonTypeId,
  type IDungeonLayout,
} from "@lorahworld/common/Dungeons";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import { PLAYER_COLLISION_RADIUS } from "@lorahworld/common/physics";
import calculateCameraPosition, {
  getCharacterCameraMetrics,
  type CameraPlacement,
} from "./CameraPosition";
import {
  cameraDistanceFromAnchor,
  clearCameraPlacement,
  getCameraBoomAnchor,
} from "./CameraClearance";
import { THIRD_PERSON_HIDE_CHARACTER_DISTANCE } from "./CameraCollision";
import type { ICameraCollisionWorld } from "./CameraCollision";
import { defaultCameraSettings, type CameraSettings } from "./CameraSettings";
import Position from "./Position";

const METRICS = getCharacterCameraMetrics(null);

/**
 * A dungeon as the camera meets it: wall columns on the floor (`wall_height`
 * tall, or as its features build them — a castle's towers and keep), the
 * solid blocks its features lay (a castle's drawbridge), its floor at the
 * level its features sink it to (a castle's moat), and the rock beyond the
 * map standing as high as the walls.
 */
function dungeonWorld(
  dungeon_type_id: DungeonTypeId,
  wall_height: number,
): { layout: IDungeonLayout; world: ICameraCollisionWorld; floorAt: (col: number, row: number) => number } {
  const layout = resolveDungeonLayout(dungeon_type_id, 0);
  const definition = getDungeonTypeDefinition(dungeon_type_id);
  const plain = { block_type: definition.wall_block_type, height: wall_height };
  const solidFeatures = new Set<string>(
    (layout.features?.blocks ?? [])
      .filter((block) => getBlockTypeDefinition(block.block_type).solid)
      .map((block) => `${block.tile[0]},${block.up},${block.tile[1]}`),
  );
  const floorAt = (col: number, row: number): number =>
    dungeonTileGround(layout, definition.floor_terrain_type, col, row).level;
  const wallHeightAt = (x: number, z: number): number => {
    const [col, row] = worldCellToDungeonTile(x, z);
    return isDungeonWallTile(layout, col, row) ? dungeonWallColumnAt(layout, plain, col, row).height : 0;
  };
  return {
    layout,
    floorAt,
    world: {
      isSolidBlockAt: (x, y, z) =>
        (y >= 0 && y < wallHeightAt(x, z)) || solidFeatures.has(`${x},${y},${z}`),
      sampleTerrainHeight: (x, z) =>
        x < 0 || z < 0 || x >= layout.width || z >= layout.depth
          ? wall_height
          : floorAt(Math.floor(x), Math.floor(z)),
    },
  };
}

const cryptWorld = () => dungeonWorld("old_crypt", 4);

function isInsideWorld(world: ICameraCollisionWorld, point: Position): boolean {
  return (
    world.isSolidBlockAt(Math.floor(point.x), Math.floor(point.y), Math.floor(point.z)) ||
    point.y < world.sampleTerrainHeight!(point.x, point.z)
  );
}

function placeClear(
  world: ICameraCollisionWorld,
  player: Position,
  settings: CameraSettings,
  yaw: number,
  pitch: number,
): { placement: CameraPlacement; cleared: CameraPlacement; fraction: number } {
  const placement = calculateCameraPosition(player, { yaw, pitch }, settings, 0, METRICS);
  const { placement: cleared, clearance } = clearCameraPlacement({
    placement,
    anchor: getCameraBoomAnchor(player, 0, METRICS),
    mode: settings.mode,
    world,
    pivotRise: METRICS.boomPivotRise,
  });
  return { placement, cleared, fraction: Math.min(clearance.pivot, clearance.boom) };
}

describe("the camera in a dungeon", () => {
  test("the third-person camera never ends up inside a wall or the rock, in any dungeon", () => {
    const NEAR = 0.1;
    const probes = [[0, 0, 0], [NEAR, 0, 0], [-NEAR, 0, 0], [0, NEAR, 0], [0, -NEAR, 0], [0, 0, NEAR], [0, 0, -NEAR]] as const;
    for (const definition of listDungeonTypeDefinitions()) {
      const { layout, world, floorAt } = dungeonWorld(definition.dungeon_type_id, definition.wall_height);
      const buried: string[] = [];
      let pulledIn = 0;
      let placements = 0;
      for (let row = 0; row < layout.depth; row++) {
        for (let col = 0; col < layout.width; col++) {
          if (isDungeonWallTile(layout, col, row)) continue;
          // Standing on the floor, or on the planks over it (a castle's
          // drawbridge), or on top of what is stacked there (a castle's
          // stairs up to its wall walk)
          const floor = floorAt(col, row);
          const planked = world.isSolidBlockAt(col, -1, row) && floor < 0;
          let feet: number = planked ? 0 : floor;
          while (world.isSolidBlockAt(col, feet, row)) feet += 1;
          const player = new Position(col + 0.5, feet, row + 0.5);
          for (let step = 0; step < 8; step++) {
            for (const pitch of [-0.7, -0.17, 0.4, 0.78]) {
              for (const shoulderOffset of [0, 1.25, -3]) {
                const settings = { ...defaultCameraSettings, mode: "third_person" as const, shoulderOffset };
                const { cleared, fraction } = placeClear(world, player, settings, (step * Math.PI) / 4, pitch);
                placements += 1;
                if (fraction < 1) pulledIn += 1;
                // The camera, and its near plane all round it, stay in the open
                const inside = probes.some(([dx, dy, dz]) =>
                  isInsideWorld(
                    world,
                    new Position(cleared.position.x + dx, cleared.position.y + dy, cleared.position.z + dz),
                  ),
                );
                if (inside) buried.push(`(${col}, ${row}) yaw step ${step}, pitch ${pitch}, shoulder ${shoulderOffset}`);
              }
            }
          }
        }
      }
      expect({ dungeon: definition.dungeon_type_id, buried }).toEqual({
        dungeon: definition.dungeon_type_id,
        buried: [],
      });
      // The halls are narrow enough that the boom is often pulled in
      expect(pulledIn).toBeGreaterThan(placements / 10);
    }
    // Every floor tile of every dungeon — the castle's courtyards and moat
    // among them — takes a while
  }, 60_000);

  test("pulling the camera in keeps the crosshair on the same aim point", () => {
    // In the Golem Forge's entry hall, looking east with the west wall
    // (six high, over the boom's pivot) close behind
    const { world } = dungeonWorld("golem_forge", 6);
    const player = new Position(3.5, 0, 5.5);
    const { placement, cleared, fraction } = placeClear(
      world,
      player,
      { ...defaultCameraSettings, mode: "third_person" },
      Math.PI / 2,
      -0.17,
    );
    expect(fraction).toBeLessThan(1);
    expect(cleared.lookTarget).toEqual(placement.lookTarget);
    expect(cleared.position.x).toBeGreaterThan(2);
  });

  test("backed against a wall, the camera comes in and looks out over the head, keeping the character in frame", () => {
    // The Golem Forge's entry hall: walls six high, the west one 2.5 behind
    const { world } = dungeonWorld("golem_forge", 6);
    const player = new Position(4.5, 0, 4.5);
    const settings: CameraSettings = { ...defaultCameraSettings, mode: "third_person" };
    const { placement, cleared, fraction } = placeClear(world, player, settings, Math.PI / 2, -0.17);
    expect(fraction).toBeLessThan(0.5);
    // Just in front of the wall, above the boom's pivot over the head but
    // below the full boom's height
    expect(cleared.position.x).toBeGreaterThan(2);
    expect(cleared.position.y).toBeGreaterThan(player.y + METRICS.eyeHeight + METRICS.boomPivotRise);
    expect(cleared.position.y).toBeLessThan(placement.position.y);
    const anchor = getCameraBoomAnchor(player, 0, METRICS);
    expect(cameraDistanceFromAnchor(cleared, anchor)).toBeGreaterThan(THIRD_PERSON_HIDE_CHARACTER_DISTANCE);
    // Looking at the aim point, the middle of the head is well below the
    // middle of the screen (off the crosshair) but within the view (half
    // the 50° field of view)
    const toTarget = cleared.lookTarget.clone().sub(cleared.position).normalize();
    const toHead = anchor.clone().sub(cleared.position).normalize();
    const headBelowCrosshairDegrees = (Math.acos(toTarget.dot(toHead)) * 180) / Math.PI;
    expect(headBelowCrosshairDegrees).toBeGreaterThan(14);
    expect(headBelowCrosshairDegrees).toBeLessThan(25);
  });

  test("a low ceiling draws the camera in under it", () => {
    // A tunnel three blocks high (room to stand) running along x, its roof at y = 3
    const roof = (_x: number, y: number, z: number): boolean => y === 3 && z >= -1 && z <= 1;
    const world = { isSolidBlockAt: roof, sampleTerrainHeight: () => 0 };
    const player = new Position(0.5, 0, 0.5);
    const settings: CameraSettings = { ...defaultCameraSettings, mode: "third_person" };
    const { cleared, fraction } = placeClear(world, player, settings, Math.PI / 2, -0.17);
    expect(fraction).toBeLessThan(1);
    expect(cleared.position.y).toBeLessThan(3);
    expect(isInsideWorld(world, cleared.position)).toBe(false);
  });

  test("the first-person camera stays out of a wall the character's face is pressed to", () => {
    const { world } = cryptWorld();
    // Nose to the entry chamber's west wall (its face at x = 2)
    const player = new Position(2 + PLAYER_COLLISION_RADIUS, 0, 5.5);
    const settings: CameraSettings = { ...defaultCameraSettings, mode: "first_person" };
    const { placement, cleared, fraction } = placeClear(world, player, settings, -Math.PI / 2, 0);
    expect(placement.position.x).toBeLessThan(2);
    expect(fraction).toBeLessThan(1);
    expect(cleared.position.x).toBeGreaterThan(2);
    // Still looking the same way
    expect(cleared.lookTarget.x - cleared.position.x).toBeCloseTo(
      placement.lookTarget.x - placement.position.x,
    );
  });
});

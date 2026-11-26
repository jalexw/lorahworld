// ITestWorldDefinition.ts
//
// A test world is a hardcoded, fully deterministic world layout used by e2e
// gameplay tests (and by anyone who wants a predictable sandbox): a fixed
// world id paired with a hand-authored terrain generator that lays out the
// exact scene the tests walk through. Test worlds live in the shared package
// so the server can serve them (boot with DEFAULT_WORLD_ID=<world_id>, or an
// admin creates a copy under any id from the worlds page's create dialog) and
// tests can rebuild the identical world in-process without a server.

import type { IChunkTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import type { AtmosphereTypeId } from "@/Atmosphere/AtmosphereType";
import type {
  BuildingSetting,
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  MobDespawningSetting,
  MobSpawningSetting,
  PvpSetting,
  WorldId,
  WorldMovementFriction,
} from "@/WorldDefinition";

export interface ITestWorldDefinition {
  /** The fixed world id a server serves this test world under. */
  world_id: WorldId;
  /** Human-readable name (used as the world row's name). */
  display_name: string;
  /** What the fixture lays out and which mechanics it exists to exercise. */
  description: string;
  /**
   * The world's mob spawning setting. Test worlds exercising non-combat
   * mechanics should be "no-mobs" so randomly spawned mobs — animals
   * included — can never wander into (and flake) a test.
   */
  mob_spawning: MobSpawningSetting;
  /**
   * The world's mob despawning setting. Fixtures should be "never": a test
   * that places mobs by hand and walks its player away must find them where
   * it left them, not culled by the distant-mob timer.
   */
  mob_despawning: MobDespawningSetting;
  /**
   * What a player's inventory does when they die in the world. Fixtures
   * should be "keep_all": a test that kills its player must not litter the
   * scene with drops it did not ask for.
   */
  inventory_on_death: InventoryOnDeathSetting;
  /**
   * Whether rifts to dungeons open in the world. Fixtures should be
   * "disabled": a rift tearing open beside a test's player would put
   * blocks in a scene laid out to exact coordinates.
   */
  dungeon_portals: DungeonPortalsSetting;
  /**
   * Whether players may change the world's blocks. Fixtures should be
   * "enabled" unless they test the opposite: building, tilling and the
   * like are much of what they exercise.
   */
  building: BuildingSetting;
  /**
   * Whether players may hurt each other in the world. Fixtures should be
   * "enabled", like a new world, unless they test the opposite.
   */
  pvp: PvpSetting;
  /**
   * The world's ground / air movement friction (per second). Fixtures that
   * walk players across exact coordinates should keep the defaults so a
   * retune of the shipped feel never silently shifts their expectations.
   */
  movement_friction: WorldMovementFriction;
  /**
   * The world's atmosphere type. Fixtures should be "overworld": the open
   * sky has no fog, so screenshots and visual checks see the whole scene.
   */
  atmosphere: AtmosphereTypeId;
  /**
   * The hand-authored generator that produces the world. Test world
   * generators must be deterministic like every generator, and additionally
   * ignore the seed entirely: the same scene is produced whatever the world
   * id hashes to, so tests can rely on exact coordinates.
   */
  terrain_generator: IChunkTerrainGenerator;
}

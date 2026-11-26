// create-world-options.ts
//
// What the create world dialog offers, read off the registries: every
// terrain generator a world can be created with (the public world generators,
// then the test world fixtures), and one template per hardcoded test world
// carrying the fixture's own settings. Built by the worlds page's server
// component and handed to the dialog as plain data, so the generators' code
// never ships to the browser just to name them.

import {
  listTerrainGenerators,
  type IChunkTerrainGenerator,
} from "@lorahworld/common/ChunkTerrainGenerator";
import {
  listTestWorlds,
  type ITestWorldDefinition,
} from "@lorahworld/common/TestWorlds";
import type { CreateWorldRequest } from "@lorahworld/common/SocketEvents";

/** The settings a template fills in (everything but the id and name). */
export type TCreateWorldSettings = Omit<CreateWorldRequest, "id" | "name">;

export interface ICreateWorldGeneratorOption {
  id: string;
  display_name: string;
  description: string;
  /** A test world fixture's generator (seed-independent, hand-authored). */
  is_test_fixture: boolean;
}

export interface ICreateWorldTestWorldTemplate {
  /** The fixture's own world id, suggested as the new world's id. */
  world_id: string;
  display_name: string;
  description: string;
  settings: TCreateWorldSettings;
}

export interface ICreateWorldOptions {
  generators: readonly ICreateWorldGeneratorOption[];
  test_worlds: readonly ICreateWorldTestWorldTemplate[];
}

function toGeneratorOption(
  generator: IChunkTerrainGenerator,
  is_test_fixture: boolean,
): ICreateWorldGeneratorOption {
  return {
    id: generator.id,
    display_name: generator.display_name,
    description: generator.description,
    is_test_fixture,
  };
}

function toTestWorldTemplate(
  world: ITestWorldDefinition,
): ICreateWorldTestWorldTemplate {
  return {
    world_id: world.world_id,
    display_name: world.display_name,
    description: world.description,
    settings: {
      terrain_generator: world.terrain_generator.id,
      atmosphere: world.atmosphere,
      mob_spawning: world.mob_spawning,
      mob_despawning: world.mob_despawning,
      inventory_on_death: world.inventory_on_death,
      dungeon_portals: world.dungeon_portals,
      building: world.building,
      pvp: world.pvp,
      ground_friction: world.movement_friction.ground_friction,
      air_friction: world.movement_friction.air_friction,
    },
  };
}

export function buildCreateWorldOptions(): ICreateWorldOptions {
  const testWorlds: readonly ITestWorldDefinition[] = listTestWorlds();
  return {
    generators: [
      ...listTerrainGenerators().map((generator) =>
        toGeneratorOption(generator, false),
      ),
      ...testWorlds.map((world) =>
        toGeneratorOption(world.terrain_generator, true),
      ),
    ],
    test_worlds: testWorlds.map(toTestWorldTemplate),
  };
}

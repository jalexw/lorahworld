// create-world-select-options.ts
//
// The option lists behind the create world dialog's selects, walked off the
// registries and label tables: templates (a standard world, or a copy of a
// test world), terrain generators (world generators, then test world
// fixtures), atmospheres, and each per-world setting (rifts to dungeons
// included).

import {
  DUNGEON_PORTALS_SETTINGS,
  BUILDING_SETTINGS,
  INVENTORY_ON_DEATH_SETTINGS,
  MOB_DESPAWNING_SETTINGS,
  MOB_SPAWNING_SETTINGS,
  PVP_SETTINGS,
  type DungeonPortalsSetting,
  type BuildingSetting,
  type InventoryOnDeathSetting,
  type MobDespawningSetting,
  type MobSpawningSetting,
  type PvpSetting,
} from "@lorahworld/common/WorldDefinition";
import {
  listAtmosphereTypeDefinitions,
  type AtmosphereTypeId,
} from "@lorahworld/common/Atmosphere";
import { getMobSpawningLabel } from "@/lib/mob-spawning-labels";
import { getMobDespawningLabel } from "@/lib/mob-despawning-labels";
import { getInventoryOnDeathLabel } from "@/lib/inventory-on-death-labels";
import { getDungeonPortalsLabel } from "@/lib/dungeon-portals-labels";
import { getBuildingLabel } from "@/lib/building-labels";
import { getPvpLabel } from "@/lib/pvp-labels";
import type { ICreateWorldGeneratorOption } from "./create-world-options";
import {
  STANDARD_WORLD_TEMPLATE_ID,
  type ICreateWorldTemplate,
} from "./create-world-form";
import type { IWorldSettingOptionGroup } from "./WorldSettingSelect";

export const ATMOSPHERE_OPTIONS: IWorldSettingOptionGroup<AtmosphereTypeId>[] = [
  {
    options: listAtmosphereTypeDefinitions().map((atmosphere) => ({
      value: atmosphere.id,
      label: atmosphere.display_name,
      description: atmosphere.description,
    })),
  },
];

export const MOB_SPAWNING_OPTIONS: IWorldSettingOptionGroup<MobSpawningSetting>[] = [
  {
    options: MOB_SPAWNING_SETTINGS.map((value) => ({
      value,
      ...getMobSpawningLabel(value),
    })),
  },
];

export const MOB_DESPAWNING_OPTIONS: IWorldSettingOptionGroup<MobDespawningSetting>[] = [
  {
    options: MOB_DESPAWNING_SETTINGS.map((value) => ({
      value,
      ...getMobDespawningLabel(value),
    })),
  },
];

export const INVENTORY_ON_DEATH_OPTIONS: IWorldSettingOptionGroup<InventoryOnDeathSetting>[] = [
  {
    options: INVENTORY_ON_DEATH_SETTINGS.map((value) => ({
      value,
      ...getInventoryOnDeathLabel(value),
    })),
  },
];

export const DUNGEON_PORTALS_OPTIONS: IWorldSettingOptionGroup<DungeonPortalsSetting>[] = [
  {
    options: DUNGEON_PORTALS_SETTINGS.map((value) => ({
      value,
      ...getDungeonPortalsLabel(value),
    })),
  },
];

export const BUILDING_OPTIONS: IWorldSettingOptionGroup<BuildingSetting>[] = [
  {
    options: BUILDING_SETTINGS.map((value) => ({
      value,
      ...getBuildingLabel(value),
    })),
  },
];

export const PVP_OPTIONS: IWorldSettingOptionGroup<PvpSetting>[] = [
  {
    options: PVP_SETTINGS.map((value) => ({
      value,
      ...getPvpLabel(value),
    })),
  },
];

export function templateGroups(
  templates: readonly ICreateWorldTemplate[],
): IWorldSettingOptionGroup<string>[] {
  const toOption = (template: ICreateWorldTemplate) => ({
    value: template.id,
    label: template.label,
    description: template.description,
  });
  return [
    {
      options: templates
        .filter((template) => template.id === STANDARD_WORLD_TEMPLATE_ID)
        .map(toOption),
    },
    {
      label: "Copy of a test world",
      options: templates
        .filter((template) => template.id !== STANDARD_WORLD_TEMPLATE_ID)
        .map(toOption),
    },
  ];
}

export function generatorGroups(
  generators: readonly ICreateWorldGeneratorOption[],
): IWorldSettingOptionGroup<string>[] {
  const group = (label: string, is_test_fixture: boolean) => ({
    label,
    options: generators
      .filter((generator) => generator.is_test_fixture === is_test_fixture)
      .map((generator) => ({
        value: generator.id,
        label: generator.display_name,
        description: generator.description,
        detail: generator.id,
      })),
  });
  return [
    group("World generators", false),
    group("Test world fixtures", true),
  ];
}

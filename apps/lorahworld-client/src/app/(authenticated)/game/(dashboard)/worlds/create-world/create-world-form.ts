// create-world-form.ts
//
// The create world dialog's form state, as pure functions: the templates it
// starts from (a standard world on the server's defaults for new worlds, or a
// copy of one of the hardcoded test worlds) and applying one. Turning the
// form into a request lives in create-world-form-validation.ts.

import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import {
  MAX_WORLD_ID_LENGTH,
  MAX_WORLD_NAME_LENGTH,
} from "@lorahworld/common/WorldDefinition";
import type {
  ICreateWorldTestWorldTemplate,
  TCreateWorldSettings,
} from "./create-world-options";

/** The server's defaults for new worlds (the standard template's settings). */
export type TCreateWorldDefaults = Pick<
  LorahworldServerConfig,
  | "default_terrain_generator"
  | "default_atmosphere"
  | "default_mob_spawning"
  | "default_mob_despawning"
  | "default_inventory_on_death"
  | "default_dungeon_portals"
  | "default_building"
  | "default_pvp"
  | "default_ground_friction"
  | "default_air_friction"
>;

export const STANDARD_WORLD_TEMPLATE_ID = "standard" as const;

export interface ICreateWorldTemplate {
  /** `standard`, or `test:<world id>` for a test world. */
  id: string;
  label: string;
  description: string;
  /** Id the template suggests for the new world ("" suggests none). */
  suggested_id: string;
  /** Name the template suggests ("" falls back to the id). */
  suggested_name: string;
  settings: TCreateWorldSettings;
}

export function listCreateWorldTemplates(
  defaults: TCreateWorldDefaults,
  test_worlds: readonly ICreateWorldTestWorldTemplate[],
): ICreateWorldTemplate[] {
  return [
    {
      id: STANDARD_WORLD_TEMPLATE_ID,
      label: "Standard world",
      description:
        "A world to play in, starting from this server's defaults for new worlds. Its id seeds the terrain.",
      suggested_id: "",
      suggested_name: "",
      settings: {
        terrain_generator: defaults.default_terrain_generator,
        atmosphere: defaults.default_atmosphere,
        mob_spawning: defaults.default_mob_spawning,
        mob_despawning: defaults.default_mob_despawning,
        inventory_on_death: defaults.default_inventory_on_death,
        dungeon_portals: defaults.default_dungeon_portals,
        building: defaults.default_building,
        pvp: defaults.default_pvp,
        ground_friction: defaults.default_ground_friction,
        air_friction: defaults.default_air_friction,
      },
    },
    ...test_worlds.map(
      (world): ICreateWorldTemplate => ({
        id: `test:${world.world_id}`,
        label: world.display_name,
        description: world.description,
        suggested_id: world.world_id,
        suggested_name: world.display_name,
        settings: world.settings,
      }),
    ),
  ];
}

/** The stored worlds' ids and names — both must be unique. */
export interface ICreateWorldExistingWorlds {
  ids: readonly string[];
  names: readonly string[];
}

/** The form's fields: settings as chosen, friction as typed. */
export interface ICreateWorldFormState
  extends Omit<TCreateWorldSettings, "ground_friction" | "air_friction"> {
  template_id: string;
  id: string;
  name: string;
  ground_friction: string;
  air_friction: string;
  /**
   * What the form last filled into the id / name itself: a template change
   * replaces a value still equal to its autofill, never one the admin typed.
   */
  autofilled_id: string;
  autofilled_name: string;
}

/**
 * `base`, or the first of `base<sep>2`, `base<sep>3`, … not already taken
 * (cut short to fit `max_length`). An empty base suggests nothing.
 */
function suggestFreeValue(
  base: string,
  taken: readonly string[],
  separator: string,
  max_length: number,
): string {
  if (base === "" || !taken.includes(base)) {
    return base;
  }
  for (let n = 2; ; n++) {
    const suffix = `${separator}${n}`;
    const candidate = `${base.slice(0, max_length - suffix.length)}${suffix}`;
    if (!taken.includes(candidate)) {
      return candidate;
    }
  }
}

/** A free world id near `base`: `test-flat`, else `test-flat-2`, … */
export function suggestFreeWorldId(
  base: string,
  existing_ids: readonly string[],
): string {
  return suggestFreeValue(base, existing_ids, "-", MAX_WORLD_ID_LENGTH);
}

/** A free world name near `base`: `Flat Test World`, else `… 2`, … */
export function suggestFreeWorldName(
  base: string,
  existing_names: readonly string[],
): string {
  return suggestFreeValue(base, existing_names, " ", MAX_WORLD_NAME_LENGTH);
}

/** Start from a template (the form is null when the dialog first opens). */
export function applyCreateWorldTemplate(
  form: ICreateWorldFormState | null,
  template: ICreateWorldTemplate,
  existing: ICreateWorldExistingWorlds,
): ICreateWorldFormState {
  const suggested_id = suggestFreeWorldId(template.suggested_id, existing.ids);
  const suggested_name = suggestFreeWorldName(
    template.suggested_name,
    existing.names,
  );
  const { ground_friction, air_friction, ...settings } = template.settings;
  return {
    ...settings,
    template_id: template.id,
    id: !form || form.id === form.autofilled_id ? suggested_id : form.id,
    name: !form || form.name === form.autofilled_name ? suggested_name : form.name,
    ground_friction: String(ground_friction),
    air_friction: String(air_friction),
    autofilled_id: suggested_id,
    autofilled_name: suggested_name,
  };
}

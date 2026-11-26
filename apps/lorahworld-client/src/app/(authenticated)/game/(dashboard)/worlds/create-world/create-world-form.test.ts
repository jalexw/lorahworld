import { describe, expect, test } from "bun:test";
import {
  FARM_TEST_WORLD_ID,
  FLAT_TEST_WORLD_GENERATOR_ID,
  FLAT_TEST_WORLD_ID,
  listTestWorlds,
} from "@lorahworld/common/TestWorlds";
import { MAX_WORLD_ID_LENGTH } from "@lorahworld/common/WorldDefinition";
import { buildCreateWorldOptions } from "./create-world-options";
import {
  applyCreateWorldTemplate,
  listCreateWorldTemplates,
  STANDARD_WORLD_TEMPLATE_ID,
  suggestFreeWorldId,
  suggestFreeWorldName,
  type ICreateWorldExistingWorlds,
  type ICreateWorldFormState,
  type ICreateWorldTemplate,
  type TCreateWorldDefaults,
} from "./create-world-form";
import {
  validateCreateWorldForm,
  visibleCreateWorldFormErrors,
} from "./create-world-form-validation";

const DEFAULTS: TCreateWorldDefaults = {
  default_terrain_generator: "biome_v1",
  default_atmosphere: "overworld",
  default_mob_spawning: "standard",
  default_mob_despawning: "distant",
  default_inventory_on_death: "keep_all",
  default_dungeon_portals: "enabled",
  default_building: "enabled",
  default_pvp: "enabled",
  default_ground_friction: 11,
  default_air_friction: 1.9,
};

const OPTIONS = buildCreateWorldOptions();
const TEMPLATES: ICreateWorldTemplate[] = listCreateWorldTemplates(
  DEFAULTS,
  OPTIONS.test_worlds,
);

function template(id: string): ICreateWorldTemplate {
  const found = TEMPLATES.find((candidate) => candidate.id === id);
  if (!found) {
    throw new Error(`no template '${id}'`);
  }
  return found;
}

const NONE: ICreateWorldExistingWorlds = { ids: [], names: [] };

const STANDARD = template(STANDARD_WORLD_TEMPLATE_ID);
const FLAT = template(`test:${FLAT_TEST_WORLD_ID}`);
const FARM = template(`test:${FARM_TEST_WORLD_ID}`);

function standardForm(
  overrides: Partial<ICreateWorldFormState> = {},
): ICreateWorldFormState {
  return { ...applyCreateWorldTemplate(null, STANDARD, NONE), ...overrides };
}

describe("create world options", () => {
  test("lists the world generators before every test world fixture", () => {
    const fixtures = OPTIONS.generators.filter((option) => option.is_test_fixture);
    expect(fixtures.map((option) => option.id)).toEqual(
      listTestWorlds().map((world) => world.terrain_generator.id),
    );
    expect(OPTIONS.generators[0]?.is_test_fixture).toBe(false);
    expect(OPTIONS.generators.some((option) => option.id === "biome_v1")).toBe(
      true,
    );
  });
});

describe("create world templates", () => {
  test("the standard template is first and carries the server's defaults", () => {
    expect(TEMPLATES[0]).toBe(STANDARD);
    expect(STANDARD.settings).toEqual({
      terrain_generator: "biome_v1",
      atmosphere: "overworld",
      mob_spawning: "standard",
      mob_despawning: "distant",
      inventory_on_death: "keep_all",
      dungeon_portals: "enabled",
      building: "enabled",
      pvp: "enabled",
      ground_friction: 11,
      air_friction: 1.9,
    });
    expect(TEMPLATES).toHaveLength(1 + listTestWorlds().length);
  });

  test("a test world template carries the fixture's generator and settings", () => {
    const form = applyCreateWorldTemplate(null, FLAT, NONE);
    expect(form).toMatchObject({
      template_id: `test:${FLAT_TEST_WORLD_ID}`,
      id: FLAT_TEST_WORLD_ID,
      name: "Flat Test World",
      terrain_generator: FLAT_TEST_WORLD_GENERATOR_ID,
      mob_spawning: "no-mobs",
      mob_despawning: "never",
    });
  });

  test("suggests a free id and name when the fixture's own are taken", () => {
    const form = applyCreateWorldTemplate(null, FLAT, {
      ids: [FLAT_TEST_WORLD_ID, `${FLAT_TEST_WORLD_ID}-2`],
      names: ["Flat Test World"],
    });
    expect(form.id).toBe(`${FLAT_TEST_WORLD_ID}-3`);
    expect(form.name).toBe("Flat Test World 2");
  });

  test("switching templates replaces autofilled values but keeps typed ones", () => {
    const flat = applyCreateWorldTemplate(null, FLAT, NONE);
    const farm = applyCreateWorldTemplate(flat, FARM, NONE);
    expect(farm.id).toBe(FARM_TEST_WORLD_ID);
    expect(farm.name).toBe("Farm Test World");

    const typed = { ...flat, id: "my-sandbox" };
    const typedThenFarm = applyCreateWorldTemplate(typed, FARM, NONE);
    expect(typedThenFarm.id).toBe("my-sandbox");
    expect(typedThenFarm.name).toBe("Farm Test World");

    // Back to the standard template: the fixture's name was only autofilled.
    expect(applyCreateWorldTemplate(farm, STANDARD, NONE).name).toBe("");
  });
});

describe("suggesting free ids and names", () => {
  test("keeps a free id, suggests nothing for an empty base", () => {
    expect(suggestFreeWorldId("realm", ["other"])).toBe("realm");
    expect(suggestFreeWorldId("", [""])).toBe("");
  });

  test("names count up with a space", () => {
    expect(suggestFreeWorldName("Realm", ["Realm", "Realm 2"])).toBe("Realm 3");
  });

  test("stays within the id length limit", () => {
    const base = "x".repeat(MAX_WORLD_ID_LENGTH);
    const suggested = suggestFreeWorldId(base, [base]);
    expect(suggested).toHaveLength(MAX_WORLD_ID_LENGTH);
    expect(suggested.endsWith("-2")).toBe(true);
  });
});

describe("validateCreateWorldForm", () => {
  test("builds the request, trimming and falling back to the id for a blank name", () => {
    const validation = validateCreateWorldForm(
      standardForm({ id: "  far_realm ", name: " ", ground_friction: "4.5" }),
      NONE,
    );
    expect(validation).toEqual({
      ok: true,
      errors: {},
      request: {
        id: "far_realm",
        name: "far_realm",
        terrain_generator: "biome_v1",
        atmosphere: "overworld",
        mob_spawning: "standard",
        mob_despawning: "distant",
        inventory_on_death: "keep_all",
        dungeon_portals: "enabled",
        building: "enabled",
        pvp: "enabled",
        ground_friction: 4.5,
        air_friction: 1.9,
      },
    });
  });

  test("flags an empty id without blaming the blank name", () => {
    const validation = validateCreateWorldForm(standardForm(), NONE);
    expect(validation.ok).toBe(false);
    expect(Object.keys(validation.errors)).toEqual(["id"]);
  });

  test("flags ids a chat command could not name, and ids already taken", () => {
    expect(
      validateCreateWorldForm(standardForm({ id: "far realm" }), NONE).errors.id,
    ).toContain("letters, digits");
    expect(
      validateCreateWorldForm(standardForm({ id: "lorahworld" }), {
        ids: ["lorahworld"],
        names: [],
      }).errors.id,
    ).toBe("A world with this ID already exists.");
  });

  test("flags a name already taken, including one a blank name takes from the id", () => {
    const existing = { ids: ["old"], names: ["Far Realm", "realm"] };
    expect(
      validateCreateWorldForm(
        standardForm({ id: "far_realm", name: "Far Realm" }),
        existing,
      ).errors,
    ).toEqual({ name: "A world named 'Far Realm' already exists." });
    expect(
      validateCreateWorldForm(standardForm({ id: "realm" }), existing).errors,
    ).toEqual({ name: "A world named 'realm' already exists." });
  });

  test("flags friction that is not a number or out of range", () => {
    const { errors } = validateCreateWorldForm(
      standardForm({ id: "realm", ground_friction: "", air_friction: "-1" }),
      NONE,
    );
    expect(errors.ground_friction).toBe("Enter a number (0 is frictionless).");
    expect(errors.air_friction).toContain("negative");
  });
});

describe("visibleCreateWorldFormErrors", () => {
  test("hides errors on untouched fields until the first submit", () => {
    const form = standardForm({ ground_friction: "abc" });
    const { errors } = validateCreateWorldForm(form, NONE);
    expect(Object.keys(visibleCreateWorldFormErrors(errors, form, false))).toEqual(
      ["ground_friction"],
    );
    expect(
      Object.keys(visibleCreateWorldFormErrors(errors, form, true)).sort(),
    ).toEqual(["ground_friction", "id"]);
  });
});

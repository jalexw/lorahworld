import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { createWorldBlockDefinitionSchema } from "@/Blocks/Block";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { getSpellDefinition, getSpellProjectile } from "@/Combat/Spell";
import { MOB_DESPAWN_DISTANCE } from "@/Combat/combat-constants";
import { DefaultChunkRenderDistance, DefaultChunkSize } from "@/LorahworldServerConfig";
import {
  getStructureDefinition,
  isCellInStructureClearing,
  listStructureDefinitions,
  structureBlocks,
  structureSiteKey,
  structureTypeIds,
  STRUCTURE_TYPES,
  isStructureTypeId,
  type IFixedStructureDefinition,
  type IStructureDefinition,
  type IStructurePlan,
} from "./index";

const fixedStructures = (): IFixedStructureDefinition[] =>
  listStructureDefinitions().filter(
    (definition: IStructureDefinition): definition is IFixedStructureDefinition =>
      definition.layout === "fixed",
  );

function fixedStructure(structure_id: "goblin_camp" | "wizard_totem"): IFixedStructureDefinition {
  const definition = getStructureDefinition(structure_id);
  if (definition.layout !== "fixed") {
    throw new Error(`${structure_id} is not a fixed structure`);
  }
  return definition;
}

const blockSchema = createWorldBlockDefinitionSchema(z);

describe("structure registry", () => {
  test("every id resolves to a definition with the same id", () => {
    for (const structure_id of structureTypeIds) {
      expect(isStructureTypeId(structure_id)).toBeTrue();
      expect(getStructureDefinition(structure_id).structure_id).toBe(structure_id);
      expect(STRUCTURE_TYPES[structure_id]).toBe(getStructureDefinition(structure_id));
    }
    expect(isStructureTypeId("castle")).toBeFalse();
    expect(listStructureDefinitions().map((d) => d.structure_id)).toEqual([
      ...structureTypeIds,
    ]);
  });

  test("every block of every fixed structure lies inside its clearing and rests on or above the ground", () => {
    for (const definition of fixedStructures()) {
      expect(definition.blocks.length).toBeGreaterThan(0);
      for (const { offset, block_type } of definition.blocks) {
        expect(Math.abs(offset[0])).toBeLessThanOrEqual(definition.clear_radius);
        expect(Math.abs(offset[2])).toBeLessThanOrEqual(definition.clear_radius);
        expect(offset[1]).toBeGreaterThanOrEqual(0);
        expect(getBlockTypeDefinition(block_type)).toBeDefined();
      }
      // No two blocks share a cell
      const cells = new Set(definition.blocks.map((b) => b.offset.join(",")));
      expect(cells.size).toBe(definition.blocks.length);
    }
  });

  test("every fixed structure fits inside a default-size chunk with its clearing", () => {
    for (const definition of fixedStructures()) {
      expect(definition.clear_radius * 2).toBeLessThan(DefaultChunkSize);
    }
  });

  test("a structure's guards appear inside the chunks the server has already streamed to the player, and inside the despawn distance", () => {
    const streamed: number = DefaultChunkRenderDistance * DefaultChunkSize;
    for (const definition of listStructureDefinitions()) {
      if (definition.garrison.length === 0) {
        // Abandoned: nobody to post, nothing to trigger
        expect(definition.trigger_radius).toBe(0);
        continue;
      }
      expect(definition.trigger_radius).toBeLessThan(streamed);
      expect(definition.trigger_radius + definition.garrison_spawn_radius).toBeLessThan(
        MOB_DESPAWN_DISTANCE,
      );
      expect(definition.garrison.length).toBeGreaterThan(0);
      for (const { mob_type_id, count } of definition.garrison) {
        expect(count).toBeGreaterThan(0);
        expect(getMobTypeDefinition(mob_type_id)).toBeDefined();
      }
      expect(definition.respawn_seconds).toBeGreaterThan(0);
    }
  });

  test("the goblin camp is built round a campfire and manned by goblins", () => {
    const camp = fixedStructure("goblin_camp");
    expect(camp.blocks.find((b) => b.offset.join(",") === "0,0,0")?.block_type).toBe(
      "CAMPFIRE",
    );
    expect(camp.garrison).toEqual([{ mob_type_id: "goblin", count: 3 }]);
  });

  test("the wizard totem stacks rune blocks on a stone plinth and is manned by evil wizards", () => {
    const totem = fixedStructure("wizard_totem");
    const pole = totem.blocks.filter((b) => b.block_type === "WIZARD_TOTEM");
    expect(pole.length).toBeGreaterThanOrEqual(3);
    expect(pole.every((b) => b.offset[0] === 0 && b.offset[2] === 0)).toBeTrue();
    expect(totem.blocks.find((b) => b.offset.join(",") === "0,0,0")?.block_type).toBe("STONE");
    expect(totem.blocks.some((b) => b.block_type === "CAMPFIRE")).toBeTrue();
    expect(totem.garrison).toEqual([{ mob_type_id: "evil_wizard", count: 2 }]);
    // The wizards' weapon really is a ranged one
    const wizard = getMobTypeDefinition("evil_wizard");
    expect(wizard.ranged_attack).toBeDefined();
    expect(getSpellProjectile(getSpellDefinition(wizard.ranged_attack!.spell_id))).not.toBeNull();
    expect(wizard.spawn_weight).toBe(0);
  });
});

describe("structureBlocks", () => {
  test("translates the layout to the anchor and yields schema-valid blocks", () => {
    const plan: IStructurePlan = { structure_id: "goblin_camp", anchor: [10, 2, -7] };
    const blocks = structureBlocks(plan);
    const definition = fixedStructure("goblin_camp");
    expect(blocks).toHaveLength(definition.blocks.length);
    for (const block of blocks) {
      expect(blockSchema.safeParse(block).success).toBeTrue();
    }
    expect(blocks[0]).toEqual({
      type: "block",
      block_type: "CAMPFIRE",
      position: [10, 2, -7],
    });
    for (const block of blocks) {
      expect(isCellInStructureClearing(plan, block.position[0], block.position[2])).toBeTrue();
    }
    expect(isCellInStructureClearing(plan, 10 + definition.clear_radius + 1, -7)).toBeFalse();
  });

  test("site keys name the structure and its anchor", () => {
    expect(structureSiteKey({ structure_id: "wizard_totem", anchor: [1, -2, 3] })).toBe(
      "wizard_totem@1,-2,3",
    );
  });
});

import { describe, expect, test } from "bun:test";
import {
  getAtmosphereTypeDefinition,
  getWeatherConditionDefinition,
  listAtmosphereTypeDefinitions,
} from "@lorahworld/common/Atmosphere";
import {
  atmosphereWikiAnchorId,
  buildAtmosphereWikiStats,
  buildWeatherConditionWikiStats,
  isDefaultAtmosphere,
  weatherConditionWikiAnchorId,
} from "./atmosphere-wiki-stats";
import {
  getMobTypeDefinition,
  getSpellDefinition,
  listMobTypeDefinitions,
  listSpellDefinitions,
  MELEE_ATTACK_DAMAGE,
  type MobTypeDefinition,
} from "@lorahworld/common/Combat";
import {
  getBlockBreakSeconds,
  getItemTypeDefinition,
  listItemTypeDefinitions,
  STONE_AXE_MINING_SPEED,
  STONE_PICKAXE_MINING_SPEED,
} from "@lorahworld/common/Inventory";
import {
  buildItemWikiStats,
  describeItemUseAction,
  describeMiningSpeed,
} from "./item-wiki-stats";
import { getProjectileImpactAmount, getSpellProjectile } from "@lorahworld/common/Combat";
import { formatSeconds } from "./stat-formatting";
import { getBlockTypeDefinition,
  LEAF_BLOCK_TYPES,
} from "@lorahworld/common/Blocks";
import {
  buildSpellWikiStats,
  describeSpellEffect,
  describeSpellPower,
  listItemTypesCastingSpell,
  spellProjectileRange,
} from "./spell-wiki-stats";
import {
  BIOME_IDS,
  BIOMES_TERRAIN_GENERATOR_ID,
  SMOOTH_BIOMES_TERRAIN_GENERATOR_ID,
  SEA_LEVEL,
  DEFAULT_TERRAIN_GENERATOR_ID,
  ELEVATION_NOISE_OCTAVES,
  FLAT_TERRAIN_GENERATOR_ID,
  HILLS_TERRAIN_GENERATOR_ID,
  listTerrainGenerators,
  MAX_LAND_HEIGHT_LEVEL,
  OCEAN_HEIGHT_LEVEL,
  resolveTerrainGenerator,
  STONE_MIN_HEIGHT_LEVEL,
  STRUCTURE_MIN_CHUNK_DISTANCE,
  TREE_KINDS,
  listTreeVariants,
  BOULDER_KINDS,
} from "@lorahworld/common/ChunkTerrainGenerator";
import {
  buildMobWikiStats,
  listDungeonOnlyMobTypes,
  mobDamagePerSecond,
  mobSpawnShare,
  mobWikiAnchorId,
} from "./mob-wiki-stats";
import {
  describeMobVariants,
  listMobPreviewVariantOptions,
} from "./mob-variant-wiki-stats";
import {
  buildStructureWikiStats,
  countStructureBlocks,
  describeStructureBiomes,
  describeStructureGarrison,
  listGarrisonOnlyMobTypes,
  listStructuresGarrisonedBy,
  structureWikiAnchorId,
  describeStructureFootprint,
} from "./structure-wiki-stats";
import { describeCastleLootChests, listLootWikiEntries } from "./loot-wiki-stats";
import {
  getStructureDefinition,
  listStructureDefinitions,
} from "@lorahworld/common/Structures";
import {
  BRIDGE_TEST_WORLD_GENERATOR_ID,
  BRIDGE_TEST_WORLD_ID,
  listTestWorldTerrainGenerators,
} from "@lorahworld/common/TestWorlds";
import {
  buildTerrainGeneratorWikiStats,
  isDefaultTerrainGenerator,
  isTestWorldFixtureGenerator,
  terrainGeneratorWikiAnchorId,
} from "./terrain-generator-wiki-stats";
import type { WikiStat } from "./wiki-stat-list";
import {
  getPlayerStatDefinition,
  listPlayerStatDefinitions,
  PLAYER_STAT_BASE_VALUE,
} from "@lorahworld/common/PlayerStats";
import {
  buildPlayerStatWikiStats,
  listSpellsGovernedByStat,
  playerStatWikiAnchorId,
} from "./player-stat-wiki-stats";
import {
  BEE_HIVE_FARM_BLOCK,
  TILLABLE_BLOCK_TYPES,
  TILLABLE_TERRAIN_TYPES,
  WHEAT_FARM_BLOCK,
  WHEAT_STAGE_GROWTH_SECONDS,
} from "@lorahworld/common/Farming";
import { BEE_HIVE_GROWTH_STAGES, WHEAT_GROWTH_STAGES } from "@lorahworld/common/Blocks";
import { HOE_MINING_SPEED, HONEY_HEAL_AMOUNT } from "@lorahworld/common/Inventory";
import { GOBLIN_HOE_DROP_CHANCE } from "@lorahworld/common/Combat";
import { describeSkillTreeLevels, skillTreeTrainingWikiLink } from "./skill-wiki-stats";
import { formatDuration, formatTerrainTypeName } from "./stat-formatting";

function statValue(stats: readonly WikiStat[], label: string): unknown {
  const stat: WikiStat | undefined = stats.find(
    (candidate) => candidate.label === label,
  );
  if (!stat) {
    throw new Error(`No stat labelled '${label}'!`);
  }
  return stat.value;
}

describe("describeItemUseAction", () => {
  test("names the spell a focus casts", () => {
    expect(describeItemUseAction({ kind: "spell", spell_id: "fireball" })).toBe(
      "Casts Fireball",
    );
  });

  test("labels melee weapons and inert items", () => {
    expect(describeItemUseAction({ kind: "melee" })).toBe("Melee weapon");
    expect(describeItemUseAction(undefined)).toBe("No use action");
  });
});

describe("buildItemWikiStats", () => {
  test("a melee weapon shows the shared melee tuning", () => {
    const stats = buildItemWikiStats(getItemTypeDefinition("tree_stick"));
    expect(statValue(stats, "Damage per swing")).toBe(
      String(MELEE_ATTACK_DAMAGE),
    );
    expect(statValue(stats, "Swing arc")).toBe("120°");
  });

  test("a spell focus inherits the spell's cost and damage", () => {
    const spell = getSpellDefinition("fireball");
    const stats = buildItemWikiStats(getItemTypeDefinition("fire_staff"));
    expect(statValue(stats, "Mana cost")).toBe(String(spell.mana_cost));
    expect(statValue(stats, "Damage on hit")).toBe(
      String(getProjectileImpactAmount(getSpellProjectile(spell)!.impact)),
    );
  });

  test("a focus with a spell on each click documents both, labelled by click", () => {
    const orb = getSpellDefinition("healing_orb");
    const mend = getSpellDefinition("mend");
    if (mend.effect.kind !== "self_heal") throw new Error("mend heals the caster");
    const stats = buildItemWikiStats(getItemTypeDefinition("healing_staff"));
    expect(describeItemUseAction(getItemTypeDefinition("healing_staff").use_action)).toBe(
      "Casts Healing Orb / Mend",
    );
    expect(statValue(stats, "Left click")).toBe("Casts Healing Orb");
    expect(statValue(stats, "Left click: Mana cost")).toBe(String(orb.mana_cost));
    expect(statValue(stats, "Left click: Healing on hit")).toBe(
      String(getProjectileImpactAmount(getSpellProjectile(orb)!.impact)),
    );
    expect(statValue(stats, "Right click")).toBe("Casts Mend");
    expect(statValue(stats, "Right click: Mana cost")).toBe(String(mend.mana_cost));
    expect(statValue(stats, "Right click: Healing")).toBe(
      String(mend.effect.heal_amount),
    );
    expect(stats.some((stat) => stat.label === "Damage on hit")).toBe(false);
  });

  test("every item type in the registry documents itself", () => {
    for (const definition of listItemTypeDefinitions()) {
      expect(describeItemUseAction(definition.use_action).length)
        .toBeGreaterThan(0);
      if (definition.use_action) {
        expect(buildItemWikiStats(definition).length).toBeGreaterThan(0);
      }
    }
  });

  test("a block item shows its hardness, material and the tools that speed it up", () => {
    const wood = buildItemWikiStats(getItemTypeDefinition("wood_block"));
    expect(statValue(wood, "Hardness")).toBe(
      formatSeconds(getBlockTypeDefinition("WOOD_LOG").hardness),
    );
    expect(statValue(wood, "Material")).toBe("Wood");
    expect(statValue(wood, "Best tools")).toBe(
      `Stone Axe (${STONE_AXE_MINING_SPEED.wood}×, ${formatSeconds(getBlockBreakSeconds("WOOD_LOG", "stone_axe"))})`,
    );
    // The pickaxe quarries stone, and grass is brushed aside instantly
    const stone = buildItemWikiStats(getItemTypeDefinition("stone_block"));
    expect(statValue(stone, "Best tools")).toBe(
      `Stone Pickaxe (${STONE_PICKAXE_MINING_SPEED.stone}×, ${formatSeconds(getBlockBreakSeconds("STONE", "stone_pickaxe"))})`,
    );
    const grass = buildItemWikiStats(getItemTypeDefinition("tall_grass"));
    expect(statValue(grass, "Hardness")).toBe("Instant");
    expect(grass.some((stat) => stat.label === "Best tools")).toBe(false);
  });

  test("a tool lists its mining speeds, fastest first", () => {
    const axe = buildItemWikiStats(getItemTypeDefinition("stone_axe"));
    expect(statValue(axe, "Mining speed")).toBe("4× on Wood, 2× on Foliage");
    expect(describeMiningSpeed({ foliage: 2, wood: 4 })).toBe(
      "4× on Wood, 2× on Foliage",
    );
    const stick = buildItemWikiStats(getItemTypeDefinition("tree_stick"));
    expect(stick.some((stat) => stat.label === "Mining speed")).toBe(false);
  });

  test("every item shows its stack size and, where a block drops it, the source", () => {
    const axe = buildItemWikiStats(getItemTypeDefinition("stone_axe"));
    expect(statValue(axe, "Stack size")).toBe("1");
    // Sticks are a crafting material as much as a club, so they stack
    const stick = buildItemWikiStats(getItemTypeDefinition("tree_stick"));
    expect(statValue(stick, "Stack size")).toBe(
      String(getItemTypeDefinition("tree_stick").max_stack_size),
    );
    expect(getItemTypeDefinition("tree_stick").max_stack_size).toBeGreaterThan(1);
    // Every tree's canopy sheds a stick, and a bird's nest often leaves one of its twigs
    expect(statValue(stick, "Dropped by")).toBe(
      [
        ...LEAF_BLOCK_TYPES.map(
          (block_type) => `${getBlockTypeDefinition(block_type).display_name} (25% chance)`,
        ),
        `${getBlockTypeDefinition("BIRD_NEST").display_name} (50% chance)`,
      ].join(", "),
    );
    const dirt = buildItemWikiStats(getItemTypeDefinition("dirt_block"));
    expect(statValue(dirt, "Stack size")).toBe("64");
    // A sod of turf digs up as dirt too
    expect(statValue(dirt, "Dropped by")).toBe("Dirt Block, Grass Block");
    const staff = buildItemWikiStats(getItemTypeDefinition("fire_staff"));
    expect(staff.some((stat) => stat.label === "Dropped by")).toBe(false);
  });
});

describe("spell wiki stats", () => {
  test("range is the projectile's speed over its whole lifetime", () => {
    const spell = getSpellDefinition("fireball");
    const projectile = getSpellProjectile(spell)!;
    expect(spellProjectileRange(spell)).toBeCloseTo(
      projectile.speed * projectile.lifetime_seconds,
    );
    expect(statValue(buildSpellWikiStats(spell), "Range")).toBe("62.5 units");
    // A self-heal has no projectile, so no range
    expect(spellProjectileRange(getSpellDefinition("mend"))).toBe(0);
  });

  test("a healing spell quotes its healing, not damage, and a self-heal has no flight stats", () => {
    const orb = buildSpellWikiStats(getSpellDefinition("healing_orb"));
    expect(statValue(orb, "Healing on hit")).toBe(
      String(getProjectileImpactAmount(getSpellProjectile(getSpellDefinition("healing_orb"))!.impact)),
    );
    expect(orb.some((stat) => stat.label === "Damage on hit")).toBe(false);
    expect(orb.some((stat) => stat.label === "Range")).toBe(true);
    expect(describeSpellEffect(getSpellDefinition("healing_orb"))).toBe(
      "Healing projectile",
    );

    const mend = buildSpellWikiStats(getSpellDefinition("mend"));
    expect(statValue(mend, "Healing")).toBe("30");
    expect(statValue(mend, "Target")).toBe("The caster");
    expect(mend.some((stat) => stat.label === "Range")).toBe(false);
    expect(mend.some((stat) => stat.label === "Projectile speed")).toBe(false);
    expect(describeSpellEffect(getSpellDefinition("mend"))).toBe("Self-heal");
    expect(describeSpellPower(getSpellDefinition("fireball"))).toEqual({
      label: "Damage on hit",
      value: "25",
    });
  });

  test("the flower field documents its field rather than a damage or healing", () => {
    const field = getSpellDefinition("flower_field");
    expect(describeSpellEffect(field)).toBe("Grows flowers");
    expect(describeSpellPower(field)).toEqual({ label: "Flowers per cast", value: "Up to 18" });
    const stats = buildSpellWikiStats(field);
    expect(statValue(stats, "Flowers per cast")).toBe("Up to 18");
    expect(statValue(stats, "Kinds per field")).toBe("3");
    expect(statValue(stats, "Governed by")).toBe("Life Magic");
    expect(stats.some((stat) => stat.label === "Target")).toBe(false);
  });

  test("every spell in the registry documents itself", () => {
    for (const spell of listSpellDefinitions()) {
      expect(buildSpellWikiStats(spell).length).toBeGreaterThan(0);
    }
  });

  test("casting items are found through their use action", () => {
    expect(
      listItemTypesCastingSpell("fireball").map((item) => item.item_type_id),
    ).toEqual(["fire_staff", "ember_wand"]);
    expect(
      listItemTypesCastingSpell("waterball").map((item) => item.item_type_id),
    ).toEqual(["water_staff", "tide_wand"]);
    expect(
      listItemTypesCastingSpell("wind_gust").map((item) => item.item_type_id),
    ).toEqual(["wind_staff", "gale_wand"]);
    expect(
      listItemTypesCastingSpell("rock_blast").map((item) => item.item_type_id),
    ).toEqual(["earth_staff", "stone_wand"]);
    // The healing staff casts both life spells, one per click; its wand too
    expect(
      listItemTypesCastingSpell("healing_orb").map((item) => item.item_type_id),
    ).toEqual(["healing_staff", "willow_wand"]);
    expect(
      listItemTypesCastingSpell("mend").map((item) => item.item_type_id),
    ).toEqual(["healing_staff", "willow_wand"]);
  });

  test("a spell names the stat that governs its damage", () => {
    expect(
      statValue(buildSpellWikiStats(getSpellDefinition("fireball")), "Governed by"),
    ).toBe("Fire Magic");
    expect(
      statValue(buildSpellWikiStats(getSpellDefinition("waterball")), "Governed by"),
    ).toBe("Water Magic");
    expect(
      statValue(buildSpellWikiStats(getSpellDefinition("wind_gust")), "Governed by"),
    ).toBe("Wind Magic");
    expect(
      statValue(buildSpellWikiStats(getSpellDefinition("rock_blast")), "Governed by"),
    ).toBe("Earth Magic");
    expect(
      statValue(buildSpellWikiStats(getSpellDefinition("healing_orb")), "Governed by"),
    ).toBe("Life Magic");
    expect(
      statValue(buildSpellWikiStats(getSpellDefinition("mend")), "Governed by"),
    ).toBe("Life Magic");
  });
});

describe("player stat wiki stats", () => {
  test("every stat in the registry documents itself", () => {
    for (const definition of listPlayerStatDefinitions()) {
      const stats = buildPlayerStatWikiStats(definition);
      expect(statValue(stats, "Base value")).toBe(String(definition.base_value));
      expect(stats.length).toBeGreaterThan(0);
      expect(playerStatWikiAnchorId(definition.stat_id)).toBe(
        `stat-${definition.stat_id}`,
      );
    }
  });

  test("magic stats list the spells they govern, other stats do not", () => {
    expect(
      listSpellsGovernedByStat("fire_magic").map((spell) => spell.spell_id),
    ).toEqual([
      "fireball",
      "ember_volley",
      "meteor",
      "inner_fire",
      "hellfire",
      "flame_ward",
      "dragons_breath",
      "wildfire",
    ]);
    expect(
      listSpellsGovernedByStat("water_magic").map((spell) => spell.spell_id),
    ).toEqual(["waterball", "water_jet", "bubble_barrage", "water_walking", "maelstrom", "tidal_wave"]);
    expect(
      listSpellsGovernedByStat("wind_magic").map((spell) => spell.spell_id),
    ).toEqual([
      "wind_gust",
      "zephyr_dart",
      "gale",
      "feather_step",
      "waldgose",
      "chain_lightning",
      "repulse",
      "storm_step",
    ]);
    expect(
      listSpellsGovernedByStat("earth_magic").map((spell) => spell.spell_id),
    ).toEqual([
      "rock_blast",
      "pebble_spray",
      "boulder_toss",
      "stoneskin",
      "earthquake",
      "fissure",
      "quicksand",
    ]);
    expect(
      listSpellsGovernedByStat("life_magic").map((spell) => spell.spell_id),
    ).toEqual([
      "healing_orb",
      "mend",
      "renewal",
      "healing_wave",
      "flower_field",
      "sanctuary",
      "life_drain",
      "verdant_growth",
      "entangling_roots",
      "sacred_grove",
    ]);
    expect(
      statValue(buildPlayerStatWikiStats(getPlayerStatDefinition("life_magic")), "Governs"),
    ).toBe(
      "Healing Orb, Mend, Renewal, Healing Wave, Flower Field, Sanctuary, Life Drain, Verdant Growth, Entangling Roots, Sacred Grove",
    );
    expect(listSpellsGovernedByStat("attack")).toEqual([]);
    expect(
      statValue(buildPlayerStatWikiStats(getPlayerStatDefinition("fire_magic")), "Governs"),
    ).toBe("Fireball, Ember Volley, Meteor, Inner Fire, Hellfire, Flame Ward, Dragon's Breath, Wildfire");
    expect(
      buildPlayerStatWikiStats(getPlayerStatDefinition("attack")).some(
        (stat) => stat.label === "Governs",
      ),
    ).toBe(false);
  });

  test("the effect description quotes the base value", () => {
    const effect = String(
      statValue(buildPlayerStatWikiStats(getPlayerStatDefinition("attack")), "Effect"),
    );
    expect(effect).toContain(String(PLAYER_STAT_BASE_VALUE));
    expect(effect).toContain(String(PLAYER_STAT_BASE_VALUE * 2));
  });
});

describe("mob wiki stats", () => {
  test("a mob's stats come from its registry entry", () => {
    const imp: MobTypeDefinition = getMobTypeDefinition("imp");
    const stats: WikiStat[] = buildMobWikiStats(imp);
    expect(statValue(stats, "Health")).toBe(String(imp.max_health));
    expect(statValue(stats, "Attack damage")).toBe(String(imp.attack_damage));
    expect(statValue(stats, "Aggro radius")).toBe(`${imp.aggro_radius} units`);
    expect(statValue(stats, "Chase speed")).toBe(`${imp.move_speed} units/s`);
  });

  test("damage per second follows the attack cooldown", () => {
    const slime: MobTypeDefinition = getMobTypeDefinition("slime");
    expect(mobDamagePerSecond(slime)).toBeCloseTo(
      slime.attack_damage / slime.attack_cooldown_seconds,
    );
  });

  test("spawn shares are the registry's weights within each light, and add up to everything there", () => {
    for (const light of ["darkness", "daylight"] as const) {
      // On ordinary ground, where no ground-bound mob competes
      const shares: number[] = listMobTypeDefinitions()
        .filter((definition) => definition.spawns_in === light && !definition.spawn_terrain)
        .map(mobSpawnShare);
      expect(shares.reduce((sum, share) => sum + share, 0)).toBeCloseTo(1);
    }
    expect(mobSpawnShare(getMobTypeDefinition("slime"))).toBeCloseTo(7 / 21);
    expect(mobSpawnShare(getMobTypeDefinition("imp"))).toBeCloseTo(3 / 21);
    expect(mobSpawnShare(getMobTypeDefinition("goblin"))).toBeCloseTo(4 / 21);
    expect(mobSpawnShare(getMobTypeDefinition("skeleton"))).toBeCloseTo(4 / 21);
    expect(mobSpawnShare(getMobTypeDefinition("cave_spider"))).toBeCloseTo(3 / 21);
    expect(mobSpawnShare(getMobTypeDefinition("deer"))).toBeCloseTo(2 / 6);
    expect(mobSpawnShare(getMobTypeDefinition("rabbit"))).toBeCloseTo(3 / 6);
    expect(mobSpawnShare(getMobTypeDefinition("bear"))).toBeCloseTo(1 / 6);
    // The turkey on its own ground, against everything else out by day there
    expect(mobSpawnShare(getMobTypeDefinition("turkey"))).toBeCloseTo(4 / 10);
    // ...and so each biome's own animal, on the first ground it spawns on
    expect(mobSpawnShare(getMobTypeDefinition("sheep"))).toBeCloseTo(3 / 9);
    expect(mobSpawnShare(getMobTypeDefinition("mountain_goat"))).toBeCloseTo(3 / 9);
    expect(mobSpawnShare(getMobTypeDefinition("penguin"))).toBeCloseTo(3 / 9);
    expect(mobSpawnShare(getMobTypeDefinition("camel"))).toBeCloseTo(2 / 8);
    // The evil wizard only ever guards a wizard totem
    expect(mobSpawnShare(getMobTypeDefinition("evil_wizard"))).toBe(0);
    expect(
      statValue(buildMobWikiStats(getMobTypeDefinition("slime")), "Comes out"),
    ).toBe("In the dark");
    expect(
      statValue(buildMobWikiStats(getMobTypeDefinition("deer")), "Comes out"),
    ).toBe("By day");
  });

  test("a ground-bound animal documents the biomes it spawns in; the rest do not", () => {
    const turkey = buildMobWikiStats(getMobTypeDefinition("turkey"));
    expect(statValue(turkey, "Spawns in")).toBe("Autumn Forest");
    expect(turkey.find((stat) => stat.label === "Spawn share")?.hint).toContain("on its own ground");
    expect(statValue(turkey, "Drops")).toContain("Meat");
    const deer = buildMobWikiStats(getMobTypeDefinition("deer"));
    expect(deer.some((stat) => stat.label === "Spawns in")).toBeFalse();
    // Each biome's own animal lists every biome carpeted with its ground
    const spawnsIn: [MobTypeDefinition["mob_type_id"], string][] = [
      ["sheep", "Plains, Forest, Cherry Grove, Jungle"],
      ["mountain_goat", "Tundra, Taiga, Mountains, Snowy Mountains"],
      ["penguin", "Frozen Ocean, Stony Shore, Tundra, Taiga, Snowy Mountains"],
      ["camel", "Beach, Desert, Savanna"],
    ];
    for (const [mob_type_id, biomes] of spawnsIn) {
      const stats = buildMobWikiStats(getMobTypeDefinition(mob_type_id));
      expect(statValue(stats, "Spawns in")).toBe(biomes);
      expect(statValue(stats, "Temperament")).toBe("Passive");
      expect(statValue(stats, "Drops")).toContain("Meat");
    }
  });

  test("animals document how they run instead of how they fight, and what they drop", () => {
    const deer = buildMobWikiStats(getMobTypeDefinition("deer"));
    expect(statValue(deer, "Temperament")).toBe("Passive");
    expect(statValue(deer, "Flee speed")).toBe(
      `${getMobTypeDefinition("deer").move_speed} units/s`,
    );
    expect(deer.some((stat) => stat.label === "Attack damage")).toBeFalse();
    expect(deer.some((stat) => stat.label === "Aggro radius")).toBeFalse();
    expect(statValue(deer, "Drops")).toContain("Meat");
  });

  test("garrison-only mobs document where they spawn instead of a share, and ranged mobs their projectile", () => {
    const wizard = buildMobWikiStats(getMobTypeDefinition("evil_wizard"));
    expect(wizard.find((stat) => stat.label === "Spawns at")?.value).toBe("Wizard Totem");
    expect(wizard.some((stat) => stat.label === "Spawn share")).toBeFalse();
    expect(wizard.find((stat) => stat.label === "Ranged attack")?.value).toBe(
      "Fireball projectile",
    );
    expect(wizard.some((stat) => stat.label === "Projectile damage")).toBeTrue();
    expect(listGarrisonOnlyMobTypes().map((mob) => mob.mob_type_id)).toEqual(["evil_wizard"]);
    expect(listStructuresGarrisonedBy("goblin").map((s) => s.structure_id)).toEqual([
      "goblin_camp",
    ]);
    const goblin = buildMobWikiStats(getMobTypeDefinition("goblin"));
    expect(goblin.some((stat) => stat.label === "Spawn share")).toBeTrue();
    expect(goblin.some((stat) => stat.label === "Attack range")).toBeTrue();
  });

  test("dungeon-only mobs name the dungeons they lurk in instead of a share", () => {
    expect(listDungeonOnlyMobTypes().map((mob) => mob.mob_type_id).sort()).toEqual([
      "broodmother",
      "demon_king",
      "dread_knight",
      "hellhound",
      "stone_golem",
      "wraith",
    ]);
    const king = buildMobWikiStats(getMobTypeDefinition("demon_king"));
    expect(statValue(king, "Lurks in")).toBe("The Demon King's Castle");
    expect(statValue(king, "Ranged attack")).toBe("Meteor projectile");
    expect(king.find((stat) => stat.label === "Ranged attack")?.hint).toContain("never gives ground");
    expect(statValue(king, "Melee damage")).toBe("30");
    const golem = buildMobWikiStats(getMobTypeDefinition("stone_golem"));
    expect(golem.some((stat) => stat.label === "Spawn share")).toBeFalse();
    expect(statValue(golem, "Lurks in")).toBe("The Golem Forge");
    expect(statValue(golem, "Wander speed")).toBeDefined();
    const wraith = buildMobWikiStats(getMobTypeDefinition("wraith"));
    expect(statValue(wraith, "Lurks in")).toBe("The Barrow");
    expect(statValue(wraith, "Ranged attack")).toBe("Wind Gust projectile");
    expect(wraith.some((stat) => stat.label === "Melee damage")).toBeFalse();
    expect(wraith.find((stat) => stat.label === "Ranged attack")?.hint).toContain("backs off from anyone closer than");
    expect(statValue(buildMobWikiStats(getMobTypeDefinition("broodmother")), "Lurks in")).toBe(
      "The Spider Warren",
    );
    // A mob that roams the night and fills dungeons says both
    const skeleton = buildMobWikiStats(getMobTypeDefinition("skeleton"));
    expect(skeleton.some((stat) => stat.label === "Spawn share")).toBeTrue();
    expect(statValue(skeleton, "Dungeons")).toBe(
      "The Barrow, The Spider Warren, The Golem Forge, The Demon King's Castle",
    );
    // The wizard guards its totems and the crypts alike
    const wizard = buildMobWikiStats(getMobTypeDefinition("evil_wizard"));
    expect(statValue(wizard, "Spawns at")).toBe("Wizard Totem");
    expect(statValue(wizard, "Dungeons")).toBe("The Old Crypt, The Catacombs, The Demon King's Castle");
  });

  test("the bear fights like a monster but comes out by day, capped, in its coats", () => {
    const bear = getMobTypeDefinition("bear");
    const stats = buildMobWikiStats(bear);
    expect(statValue(stats, "Attack damage")).toBe(String(bear.attack_damage));
    expect(statValue(stats, "Comes out")).toBe("By day");
    expect(stats.find((stat) => stat.label === "Spawn share")?.hint).toContain(
      `never more than ${bear.max_per_world}`,
    );
    expect(statValue(stats, "Variants")).toBe("Brown (46%), Black (31%), Cinnamon (15%), White (8%)");
    expect(statValue(stats, "Drops")).toContain("Meat");
    expect(listMobPreviewVariantOptions(bear).map((option) => option.variant_id)).toEqual([
      "brown",
      "black",
      "cinnamon",
      "white",
    ]);
    // A type with one look has no variants row, and nothing to switch between
    const deer = getMobTypeDefinition("deer");
    expect(describeMobVariants(deer)).toBeNull();
    expect(listMobPreviewVariantOptions(deer)).toEqual([]);
    expect(statValue(buildMobWikiStats(getMobTypeDefinition("rabbit")), "Variants")).toContain(
      "Grey",
    );
  });

  test("every mob type in the registry documents itself", () => {
    for (const definition of listMobTypeDefinitions()) {
      expect(buildMobWikiStats(definition).length).toBeGreaterThan(0);
      expect(mobWikiAnchorId(definition.mob_type_id)).toBe(
        `mob-${definition.mob_type_id}`,
      );
    }
  });
});

describe("terrain generator wiki stats", () => {
  test("every generator in the registry documents itself", () => {
    for (const generator of listTerrainGenerators()) {
      expect(buildTerrainGeneratorWikiStats(generator).length).toBeGreaterThan(
        0,
      );
      expect(terrainGeneratorWikiAnchorId(generator.id)).toBe(
        `terrain-generator-${generator.id}`,
      );
    }
  });

  test("exactly one generator is the default for new worlds", () => {
    const defaults = listTerrainGenerators().filter(isDefaultTerrainGenerator);
    expect(defaults.map((generator) => generator.id)).toEqual([
      DEFAULT_TERRAIN_GENERATOR_ID,
    ]);
  });

  test("every test world fixture generator documents itself and is tagged as a fixture", () => {
    expect(listTestWorldTerrainGenerators().length).toBeGreaterThan(0);
    for (const generator of listTestWorldTerrainGenerators()) {
      expect(isTestWorldFixtureGenerator(generator)).toBe(true);
      expect(isDefaultTerrainGenerator(generator)).toBe(false);
      const stats = buildTerrainGeneratorWikiStats(generator);
      expect(stats.length).toBeGreaterThan(0);
      expect(statValue(stats, "Determinism")).toBe("Seed-independent");
    }
  });

  test("the world generators players use are never tagged as test fixtures", () => {
    for (const generator of listTerrainGenerators()) {
      expect(isTestWorldFixtureGenerator(generator)).toBe(false);
    }
  });

  test("the bridge fixture's stats name its test world and no-mobs setting", () => {
    const stats: WikiStat[] = buildTerrainGeneratorWikiStats(
      resolveTerrainGenerator(BRIDGE_TEST_WORLD_GENERATOR_ID),
    );
    expect(statValue(stats, "Serves test world")).toBe(BRIDGE_TEST_WORLD_ID);
    expect(statValue(stats, "Mob spawning")).toBe("No mobs");
    expect(statValue(stats, "Atmosphere")).toBe("Overworld");
    // The bridge deck is generated voxel blocks
    expect(statValue(stats, "Voxel decorations")).toBe("Yes");
  });

  test("the hills stats quote the shared tuning constants", () => {
    const stats: WikiStat[] = buildTerrainGeneratorWikiStats(
      resolveTerrainGenerator(HILLS_TERRAIN_GENERATOR_ID),
    );
    expect(statValue(stats, "Height levels")).toBe(
      `${OCEAN_HEIGHT_LEVEL} to ${MAX_LAND_HEIGHT_LEVEL}`,
    );
    expect(statValue(stats, "Bare stone from level")).toBe(
      String(STONE_MIN_HEIGHT_LEVEL),
    );
    expect(statValue(stats, "Voxel decorations")).toBe("None");
  });

  test("the biomes stats count the registered biomes and their trees", () => {
    const stats: WikiStat[] = buildTerrainGeneratorWikiStats(
      resolveTerrainGenerator(BIOMES_TERRAIN_GENERATOR_ID),
    );
    expect(statValue(stats, "Biomes")).toBe(String(BIOME_IDS.length));
    expect(statValue(stats, "Noise periods")).toBe(
      `Elevation ${ELEVATION_NOISE_OCTAVES.map((o) => o.period).join(" / ")} chunks`,
    );
    expect(statValue(stats, "Voxel decorations")).toBe("Yes");
    expect(statValue(stats, "Tree kinds")).toBe(String(TREE_KINDS.length));
    expect(statValue(stats, "Tree shapes")).toBe(String(listTreeVariants().length));
    expect(statValue(stats, "Boulders")).toBe(String(BOULDER_KINDS.length));
  });

  test("the smooth biomes stats describe their ground and water alongside the shared biome stats", () => {
    const stats: WikiStat[] = buildTerrainGeneratorWikiStats(
      resolveTerrainGenerator(SMOOTH_BIOMES_TERRAIN_GENERATOR_ID),
    );
    expect(statValue(stats, "Ground")).toBe("Smooth heightfield");
    expect(statValue(stats, "Sea level")).toBe(String(SEA_LEVEL));
    expect(statValue(stats, "Biomes")).toBe(String(BIOME_IDS.length));
    expect(statValue(stats, "Tree kinds")).toBe(String(TREE_KINDS.length));
    expect(statValue(stats, "Voxel decorations")).toBe("Yes");
    // The terraces' plateau levels are biome_v1's alone
    expect(stats.some((stat) => stat.label === "Height levels")).toBe(false);
  });

  test("the flat legacy world stays a plane with no decorations", () => {
    const stats: WikiStat[] = buildTerrainGeneratorWikiStats(
      resolveTerrainGenerator(FLAT_TERRAIN_GENERATOR_ID),
    );
    expect(statValue(stats, "Surface")).toBe("One flat plane at height 0");
    expect(statValue(stats, "Voxel decorations")).toBe("None");
  });
});

describe("buildAtmosphereWikiStats", () => {
  test("every atmosphere type documents its daylight cycle, weather and fog", () => {
    for (const atmosphere of listAtmosphereTypeDefinitions()) {
      const stats = buildAtmosphereWikiStats(atmosphere);
      expect(statValue(stats, "Daylight cycle")).toBeDefined();
      expect(statValue(stats, "Weather")).toBeDefined();
      expect(statValue(stats, "Fog")).toBeDefined();
      expect(atmosphereWikiAnchorId(atmosphere.id)).toBe(`atmosphere-${atmosphere.id}`);
    }
  });

  test("the overworld is the default, follows the clock and cycles through every condition", () => {
    const overworld = getAtmosphereTypeDefinition("overworld");
    expect(isDefaultAtmosphere(overworld)).toBe(true);
    const stats = buildAtmosphereWikiStats(overworld);
    expect(statValue(stats, "Daylight cycle")).toBe("Follows the world clock");
    expect(statValue(stats, "Weather")).toBe("Clear, Cloudy, Fog, Rain, Thunderstorm");
    expect(statValue(stats, "Weather spell length")).toBeDefined();
    expect(statValue(stats, "Fog")).toBe("50% to 95% of the view distance");
    expect(statValue(stats, "Dawn mist")).toBeDefined();
    expect(statValue(stats, "Sun, moon and stars")).toBe("Sun by day, moon and stars by night");
  });

  test("a cavern has no daylight, fixed weather and fog", () => {
    const cavern = getAtmosphereTypeDefinition("cavern");
    expect(isDefaultAtmosphere(cavern)).toBe(false);
    const stats = buildAtmosphereWikiStats(cavern);
    expect(statValue(stats, "Daylight cycle")).toBe("None");
    expect(statValue(stats, "Weather")).toBe("Clear");
    expect(stats.some((stat) => stat.label === "Weather spell length")).toBe(false);
    expect(statValue(stats, "Fog")).not.toBe("None");
    // Underground: no open sky, so no sun, moon or stars
    expect(statValue(stats, "Sun, moon and stars")).toBe("None");
    expect(stats.some((stat) => stat.label === "Dawn mist")).toBe(false);
  });

  test("weather conditions quote their registry modifiers", () => {
    const rain = buildWeatherConditionWikiStats(getWeatherConditionDefinition("rain"));
    expect(statValue(rain, "Precipitation")).toBe("Rain");
    expect(statValue(rain, "Light")).toBe(
      `${Math.round(getWeatherConditionDefinition("rain").light_multiplier * 100)}%`,
    );
    const clear = buildWeatherConditionWikiStats(getWeatherConditionDefinition("clear"));
    expect(statValue(clear, "Precipitation")).toBe("None");
    expect(statValue(clear, "Overcast")).toBe("0%");
    expect(statValue(clear, "Sun, moon and stars")).toBe("Visible");
    expect(statValue(rain, "Sun, moon and stars")).toBe("Hidden");
    expect(statValue(clear, "Lightning")).toBe("None");
    expect(weatherConditionWikiAnchorId("rain")).toBe("weather-rain");
    const storm = buildWeatherConditionWikiStats(getWeatherConditionDefinition("storm"));
    expect(statValue(storm, "Precipitation")).toBe("Heavy rain");
    expect(statValue(storm, "Lightning")).toMatch(/strikes a minute/);
    expect(statValue(storm, "Wind")).toBe("100%");
    const fog = buildWeatherConditionWikiStats(getWeatherConditionDefinition("fog"));
    expect(statValue(fog, "Sun, moon and stars")).toBe("25% visible");
  });
});

describe("structure wiki stats", () => {
  test("every structure documents its garrison (or loot, or villagers), footprint, blocks and biomes", () => {
    for (const definition of listStructureDefinitions()) {
      const stats = buildStructureWikiStats(definition);
      const labels = stats.map((stat) => stat.label);
      const guarded: boolean = definition.garrison.length > 0;
      const village: boolean = definition.layout === "village";
      expect(labels).toEqual([
        ...(village
          ? ["Villagers", "A typical one", "Rifts"]
          : ["Garrison", ...(guarded ? ["Trigger radius", "Respawn time"] : ["Loot chests"])]),
        "Footprint",
        guarded ? "Built from" : "Built from (a typical one)",
        "Found in",
        "Kept apart by",
        "Kept from spawn by",
      ]);
      const spacing = stats.find((stat) => stat.label === "Kept apart by");
      expect(spacing?.value).toBe(`${STRUCTURE_MIN_CHUNK_DISTANCE} chunks`);
      const exclusion = stats.find((stat) => stat.label === "Kept from spawn by");
      expect(exclusion?.value).toBe(
        definition.spawn_exclusion_chunk_radius > 0 ? `${definition.spawn_exclusion_chunk_radius} chunks` : "Nothing",
      );
      if (definition.structure_id === "town") {
        // Never rolled: it stands round every world's spawn
        expect(stats.find((stat) => stat.label === "Found in")?.value).toBe("Every biome world, round its spawn");
      } else {
        expect(describeStructureBiomes(definition.structure_id)).not.toBe("");
      }
      expect(structureWikiAnchorId(definition.structure_id)).toBe(
        `structure-${definition.structure_id}`,
      );
      const counted = countStructureBlocks(definition).reduce((sum, b) => sum + b.count, 0);
      if (definition.layout === "fixed") {
        expect(counted).toBe(definition.blocks.length);
      } else {
        expect(counted).toBeGreaterThan(1000);
      }
    }
  });

  test("the garrison and blocks are spelled out in words", () => {
    expect(describeStructureGarrison(getStructureDefinition("goblin_camp"))).toBe("3 Goblins");
    expect(describeStructureGarrison(getStructureDefinition("wizard_totem"))).toBe(
      "2 Evil Wizards",
    );
    expect(countStructureBlocks(getStructureDefinition("goblin_camp"))[0]?.block_type).toBe(
      "WOOD_LOG",
    );
    expect(describeStructureBiomes("goblin_camp")).toContain("Plains (2.5% of chunks)");
  });

  test("an abandoned castle documents its loot and its rolled footprint", () => {
    const castle = getStructureDefinition("abandoned_castle");
    if (castle.layout !== "castle") throw new Error("expected a castle");
    expect(describeStructureGarrison(castle)).toBe("None — abandoned");
    expect(describeCastleLootChests(castle)).toBe(
      "1 Castle Treasure Chest, 2–3 Castle Storeroom Chests",
    );
    expect(describeStructureFootprint(castle)).toMatch(/^\d+–\d+ × \d+–\d+ cells$/);
    const blocks = countStructureBlocks(castle).map((entry) => entry.block_type);
    for (const type of ["STONE_BRICKS", "COBBLESTONE", "STONE_STAIRS", "STONE_BATTLEMENT", "CHEST"]) {
      expect(blocks).toContain(type as never);
    }
    const treasure = listLootWikiEntries("castle_treasure");
    expect(treasure.find((entry) => entry.item_type_id === "arrow")?.label).toBe("Arrow ×12–32");
    expect(treasure.find((entry) => entry.item_type_id === "iron_sword")?.chance).toBe("45%");
  });
});

describe("farming on the item and skill pages", () => {
  test("a hoe tills the ground the tilling rules allow", () => {
    const hoe = getItemTypeDefinition("hoe");
    expect(describeItemUseAction(hoe.use_action)).toBe("Tills soil");
    const stats = buildItemWikiStats(hoe);
    const tills = String(statValue(stats, "Tills"));
    for (const terrain_type of TILLABLE_TERRAIN_TYPES) {
      expect(tills).toContain(formatTerrainTypeName(terrain_type));
    }
    for (const block_type of TILLABLE_BLOCK_TYPES) {
      expect(tills).toContain(getBlockTypeDefinition(block_type).display_name);
    }
    expect(statValue(stats, "Makes")).toBe(getBlockTypeDefinition("TILLED_SOIL").display_name);
    expect(statValue(stats, "Mining speed")).toBe(`${HOE_MINING_SPEED.earth}× on Earth`);
    expect(statValue(stats, "Carried by")).toBe(
      `Goblin (${Math.round(GOBLIN_HOE_DROP_CHANCE * 100)}% chance)`,
    );
  });

  test("seeds name the crop they sow, the soil it takes and how soon it ripens", () => {
    const seeds = getItemTypeDefinition("wheat_seeds");
    expect(describeItemUseAction(seeds.use_action)).toBe(`Sows ${WHEAT_FARM_BLOCK.display_name}`);
    const stats = buildItemWikiStats(seeds);
    expect(statValue(stats, "Sows")).toBe(WHEAT_FARM_BLOCK.display_name);
    expect(statValue(stats, "Sown on")).toBe(getBlockTypeDefinition("TILLED_SOIL").display_name);
    expect(statValue(stats, "Ripe in")).toBe(
      formatDuration(WHEAT_STAGE_GROWTH_SECONDS * (WHEAT_GROWTH_STAGES - 1)),
    );
    expect(String(statValue(stats, "Dropped by"))).toContain("Tall Grass");
    expect(String(statValue(stats, "Carried by"))).toContain("Goblin");
  });

  test("a growing block's item counts its stages; other blocks do not", () => {
    const hive = buildItemWikiStats(getItemTypeDefinition("bee_hive"));
    expect(statValue(hive, "Growth stages")).toBe(String(BEE_HIVE_GROWTH_STAGES));
    expect(hive.find((stat) => stat.label === "Growth stages")?.hint).toContain(
      BEE_HIVE_FARM_BLOCK.stage_names.at(-1),
    );
    expect(statValue(hive, "Shape")).toBe("Cube");
    const stone = buildItemWikiStats(getItemTypeDefinition("stone_block"));
    expect(stone.some((stat) => stat.label === "Growth stages")).toBe(false);
  });

  test("honey is food and wheat is produce", () => {
    const honey = getItemTypeDefinition("honey");
    expect(describeItemUseAction(honey.use_action)).toBe("Food");
    expect(statValue(buildItemWikiStats(honey), "Restores")).toBe(`${HONEY_HEAL_AMOUNT} health`);
    expect(statValue(buildItemWikiStats(honey), "Harvested from")).toBe(
      `${BEE_HIVE_FARM_BLOCK.display_name} (1–2)`,
    );
    const wheat = getItemTypeDefinition("wheat");
    expect(describeItemUseAction(wheat.use_action)).toBe("No use action");
    expect(statValue(buildItemWikiStats(wheat), "Harvested from")).toBe(
      `${WHEAT_FARM_BLOCK.display_name} (1–2)`,
    );
    // Saved seed counts too, beside the tall grass and the goblins
    expect(
      statValue(buildItemWikiStats(getItemTypeDefinition("wheat_seeds")), "Harvested from"),
    ).toBe(`${WHEAT_FARM_BLOCK.display_name} (1–2, 75% chance)`);
    expect(
      buildItemWikiStats(getItemTypeDefinition("stone_block")).some(
        (stat) => stat.label === "Harvested from",
      ),
    ).toBe(false);
  });

  test("botany is trained by harvesting, quoting each farm block's experience", () => {
    const trained = describeSkillTreeLevels("botany").find((stat) => stat.label === "Trained by");
    // In the farming registry's order: the hive, then the wheat
    expect(trained?.value).toBe(
      `${BEE_HIVE_FARM_BLOCK.harvest.experience} per bee hive harvest, ${WHEAT_FARM_BLOCK.harvest.experience} per wheat harvest`,
    );
    expect(skillTreeTrainingWikiLink("botany")?.href).toBe("/docs/farming");
    expect(skillTreeTrainingWikiLink("archery")).toBeNull();
  });
});

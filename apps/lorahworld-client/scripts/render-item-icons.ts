// render-item-icons.ts
//
// Renders the pixel-art item icons that are derived from in-game sprites
// (the grass tuft, the flowers, the fern and the mushroom, the dead bush, the stones,
// the bushes, the berries, the meat, the campfire, the pumpkin, the stone axe, the clothes, the archery kit, the sword, the battleaxe
// and the farming kit — the hoe, seeds, wheat, honey and the bee hive —, the stone stairs and
// battlement cut from the stone bricks' face, the chest and the oak fence, and the dungeons' shaped blocks — the
// demonstone stairs and battlement, the drawbridge railing, the carpet, the banner and the throne —
// and the wands and the grimoires, each drawn from one shared recipe in its own colours — the bird's nest, the torch,
// and the glass flask and the potions — one flask, empty or filled with each potion's colours —,
// the lantern and the flower pot, and the campfire's dishes — bread, the berry tart, pumpkin pie,
// mushroom stew, roast meat and the honey cake —, the stone pickaxe, the oak and thatch stairs cut
// from their own faces, the glass window, the oak table and the oak chair, the water fountain, and the
// cottagecore candles, picnic basket, tea table, rose trellis and white picket fence; the pantry shelf and
// crockery dresser from their sides and the patchwork quilt and picnic blanket from their tops; and the
// castle's portcullis, heraldic banner, suit of armour, weapon rack, ivy and cobweb, and the shepherd's
// wool, shears and bed and the dyes — one pouch filled with each dye's colour, and the angler's
// fishing rod, the fish and grilled fish)
// and from block face textures
// (the dirt, sand, stone, snow, ice, gravel, cactus, mossy stone, sandstone, stone brick, cobblestone, oak plank and wizard totem blocks,
// the cherry and birch planks, the hay bale, the bookshelf and the woven rug (its top),
// the pine planks, thatch, clay bricks, plaster, the timber frame and the barrel,
// the mossy, cracked and chiseled stone bricks and the arrow slit,
// the hedge, the crate and the woodpile (its cut ends),
// the crafting stations — the workbench and the alchemy table, their furniture drawn on their faces —
// the dungeons' walls and the drawbridge planks, the oak's,
// climate trees', the birch's and the autumn trees' logs and leaves — one face of the block, so the icon is
// the block's own material) into `public/items/*.png`, so the hotbar icon of a
// block is exactly what the block draws with — and the icons of the spells the
// skill trees teach and of the wands' own (`public/spells/*.png`), of the melee strikes
// (`public/strikes/*.png`) and of the status effects (`public/effects/*.png`).
// Re-run after changing those sprites or recipes:
//
//   bun scripts/render-item-icons.ts        (from apps/lorahworld-client)
//
// Writes minimal 16x16 RGBA PNGs with node's zlib — no image library needed.

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  renderBerriesSprite,
  renderBerryBushSprite,
  renderBushSprite,
  renderCampfireSprite,
  renderDeadBushSprite,
  renderStonesSprite,
  renderStoneAxeSprite,
  renderStonePickaxeSprite,
  renderTallGrassSprite,
  type IPixelImage,
} from "../src/game/world/textures/pixel-textures";
import { renderBlockFaceTexture, type BlockFace } from "../src/game/world/textures/block-face-textures";
import type { BlockType } from "@lorahworld/common/Blocks";
import { isFlowerBlockType } from "@lorahworld/common/Blocks";
import {
  FLOWER_ITEM_TYPES,
  getItemTypeDefinition,
} from "@lorahworld/common/Inventory";
import { renderFlowerBlockSprite } from "../src/game/world/textures/flower-sprites";
import { renderUndergrowthBlockSprite } from "../src/game/world/textures/undergrowth-sprites";
import { CLOTHING_SPRITES } from "../src/game/world/textures/clothing-sprites";
import { ARCHERY_SPRITES } from "../src/game/world/textures/archery-sprites";
import { WEAPON_SPRITES } from "../src/game/world/textures/weapon-sprites";
import { FOOD_SPRITES } from "../src/game/world/textures/food-sprites";
import { AUTUMN_SPRITES } from "../src/game/world/textures/autumn-sprites";
import { FARMING_SPRITES } from "../src/game/world/textures/farming-sprites";
import { MASONRY_SPRITES } from "../src/game/world/textures/masonry-sprites";
import { FENCE_SPRITES } from "../src/game/world/textures/fence-sprites";
import { DUNGEON_SPRITES } from "../src/game/world/textures/dungeon-sprites";
import { SPELL_ICON_SPRITES } from "../src/game/world/textures/spell-sprites";
import { STRIKE_ICON_SPRITES } from "../src/game/world/textures/strike-sprites";
import { WAND_SPRITES } from "../src/game/world/textures/wand-sprites";
import { GRIMOIRE_SPRITES } from "../src/game/world/textures/grimoire-sprites";
import { NEST_SPRITES } from "../src/game/world/textures/nest-sprites";
import { LIGHT_SPRITES } from "../src/game/world/textures/light-sprites";
import { EFFECT_ICON_SPRITES } from "../src/game/world/textures/effect-sprites";
import { POTION_SPRITES } from "../src/game/world/textures/potion-sprites";
import { COTTAGE_SPRITES } from "../src/game/world/textures/cottage-sprites";
import { COOKING_SPRITES } from "../src/game/world/textures/cooking-sprites";
import { VILLAGE_SPRITES } from "../src/game/world/textures/village-sprites";
import { FOUNTAIN_SPRITES } from "../src/game/world/textures/fountain-sprites";
import { COTTAGE_DECOR_SPRITES } from "../src/game/world/textures/cottage-decor-sprites";
import { FORTRESS_SPRITES } from "../src/game/world/textures/fortress-sprites";
import { WOOL_SPRITES } from "../src/game/world/textures/wool-sprites";
import { FISHING_SPRITES } from "../src/game/world/textures/fishing-sprites";

const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const typeBytes = new TextEncoder().encode(type);
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(typeBytes, 4);
  out.set(data, 8);
  const crcInput = new Uint8Array(typeBytes.length + data.length);
  crcInput.set(typeBytes, 0);
  crcInput.set(data, typeBytes.length);
  view.setUint32(8 + data.length, crc32(crcInput));
  return out;
}

export function encodePng(image: IPixelImage): Uint8Array {
  const { width, height, data } = image;
  const header = new Uint8Array(13);
  const headerView = new DataView(header.buffer);
  headerView.setUint32(0, width);
  headerView.setUint32(4, height);
  header[8] = 8; // bit depth
  header[9] = 6; // colour type: RGBA
  header[10] = 0; // compression
  header[11] = 0; // filter
  header[12] = 0; // interlace
  // One filter byte (0 = none) in front of every row
  const raw = new Uint8Array(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    raw.set(
      data.subarray(y * width * 4, (y + 1) * width * 4),
      y * (width * 4 + 1) + 1,
    );
  }
  const parts: Uint8Array[] = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", new Uint8Array(deflateSync(raw))),
    chunk("IEND", new Uint8Array(0)),
  ];
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const png = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    png.set(part, offset);
    offset += part.length;
  }
  return png;
}

// Every flower item's icon is the first look of the flower it plants.
const FLOWER_ICONS: Record<string, () => IPixelImage> = Object.fromEntries(
  Object.keys(FLOWER_ITEM_TYPES).map((item_type_id) => {
    const { use_action } = getItemTypeDefinition(
      item_type_id as keyof typeof FLOWER_ITEM_TYPES,
    );
    if (use_action?.kind !== "place_block" || !isFlowerBlockType(use_action.block_type)) {
      throw new Error(`Flower item ${item_type_id} does not place a flower`);
    }
    const block_type = use_action.block_type;
    return [item_type_id, () => renderFlowerBlockSprite(block_type, 0)];
  }),
);

/** A cube block item's icon: one face of the block (a side unless asked otherwise), at icon size. */
function blockFaceIcon(block_type: BlockType, face: BlockFace = "side"): () => IPixelImage {
  return (): IPixelImage => {
    const image = renderBlockFaceTexture(block_type, face);
    if (!image) {
      throw new Error(`Block ${block_type} has no face texture to render an icon from`);
    }
    return image;
  };
}

const ICONS: Record<string, () => IPixelImage> = {
  ...CLOTHING_SPRITES,
  ...ARCHERY_SPRITES,
  ...WEAPON_SPRITES,
  ...FOOD_SPRITES,
  ...FARMING_SPRITES,
  // The ground's blocks and the oak, as their faces
  dirt_block: blockFaceIcon("DIRT"),
  sand_block: blockFaceIcon("SAND"),
  stone_block: blockFaceIcon("STONE"),
  wood_block: blockFaceIcon("WOOD_LOG"),
  leaves_block: blockFaceIcon("LEAVES"),
  tall_grass: renderTallGrassSprite,
  ...FLOWER_ICONS,
  stones: renderStonesSprite,
  bush: renderBushSprite,
  berry_bush: renderBerryBushSprite,
  berries: renderBerriesSprite,
  stone_axe: renderStoneAxeSprite,
  stone_pickaxe: renderStonePickaxeSprite,
  dead_bush: renderDeadBushSprite,
  snow_block: blockFaceIcon("SNOW"),
  ice_block: blockFaceIcon("ICE"),
  gravel_block: blockFaceIcon("GRAVEL"),
  cactus: blockFaceIcon("CACTUS"),
  pine_log: blockFaceIcon("PINE_LOG"),
  acacia_log: blockFaceIcon("ACACIA_LOG"),
  jungle_log: blockFaceIcon("JUNGLE_LOG"),
  cherry_log: blockFaceIcon("CHERRY_LOG"),
  dead_log: blockFaceIcon("DEAD_LOG"),
  pine_leaves: blockFaceIcon("PINE_LEAVES"),
  acacia_leaves: blockFaceIcon("ACACIA_LEAVES"),
  jungle_leaves: blockFaceIcon("JUNGLE_LEAVES"),
  cherry_leaves: blockFaceIcon("CHERRY_LEAVES"),
  campfire: renderCampfireSprite,
  wizard_totem: blockFaceIcon("WIZARD_TOTEM"),
  birch_log: blockFaceIcon("BIRCH_LOG"),
  birch_leaves: blockFaceIcon("BIRCH_LEAVES"),
  mossy_stone_block: blockFaceIcon("MOSSY_STONE"),
  sandstone_block: blockFaceIcon("SANDSTONE"),
  // The undergrowth items' icons are the first look of the plant
  fern: () => renderUndergrowthBlockSprite("FERN", 0),
  mushroom: () => renderUndergrowthBlockSprite("MUSHROOM", 0),
  // The autumn forests' logs and leaves, and the pumpkin
  maple_log: blockFaceIcon("MAPLE_LOG"),
  maple_leaves: blockFaceIcon("MAPLE_LEAVES"),
  aspen_log: blockFaceIcon("ASPEN_LOG"),
  aspen_leaves: blockFaceIcon("ASPEN_LEAVES"),
  ...AUTUMN_SPRITES,
  // Dressed stone: the bricks and the cobbles as their faces, the stairs,
  // the battlement and the chest as sprites
  stone_bricks: blockFaceIcon("STONE_BRICKS"),
  cobblestone: blockFaceIcon("COBBLESTONE"),
  ...MASONRY_SPRITES,
  // Sawn oak boards, as their face, and the fence joined from them
  oak_planks: blockFaceIcon("OAK_PLANKS"),
  ...FENCE_SPRITES,
  // The dungeons' blocks: the walls and the drawbridge planks as their
  // faces, the shaped furnishings as sprites
  dungeon_wall: blockFaceIcon("DUNGEON_WALL"),
  barrow_stone: blockFaceIcon("BARROW_WALL"),
  webbed_rock: blockFaceIcon("WEBBED_WALL"),
  forge_basalt: blockFaceIcon("FORGE_WALL"),
  demonstone: blockFaceIcon("CASTLE_WALL"),
  drawbridge_planks: blockFaceIcon("DRAWBRIDGE"),
  ...DUNGEON_SPRITES,
  // The spell foci and books of the magic schools
  ...WAND_SPRITES,
  ...GRIMOIRE_SPRITES,
  // The bird's nest
  ...NEST_SPRITES,
  // What lights the dark: the torch
  ...LIGHT_SPRITES,
  // The crafting stations as their sides, the furniture drawn on them
  workbench: blockFaceIcon("WORKBENCH"),
  alchemy_table: blockFaceIcon("ALCHEMY_TABLE"),
  // The glass flask and the potions brewed in it
  ...POTION_SPRITES,
  // The cottage blocks (the lantern is a light, above) and the campfire's dishes
  ...COTTAGE_SPRITES,
  ...COOKING_SPRITES,
  // The village blocks, the water fountain and the cottagecore decorations
  ...VILLAGE_SPRITES,
  ...FOUNTAIN_SPRITES,
  ...COTTAGE_DECOR_SPRITES,
  // The castle blocks: the shapes drawn, the cubes their own faces
  ...FORTRESS_SPRITES,
  mossy_stone_bricks: blockFaceIcon("MOSSY_STONE_BRICKS"),
  cracked_stone_bricks: blockFaceIcon("CRACKED_STONE_BRICKS"),
  chiseled_stone_bricks: blockFaceIcon("CHISELED_STONE_BRICKS"),
  arrow_slit: blockFaceIcon("ARROW_SLIT"),
  // The shepherd's kit: wool, the shears and the bed, and the dyes — one
  // pouch filled with each dye's colour
  ...WOOL_SPRITES,
  // The angler's kit: the fishing rod, the fish and grilled fish
  ...FISHING_SPRITES,
  // The yard blocks: the hedge, the crate's braced side, the woodpile's cut ends
  hedge: blockFaceIcon("HEDGE"),
  crate: blockFaceIcon("CRATE"),
  woodpile: blockFaceIcon("WOODPILE", "end"),
};

const here = dirname(fileURLToPath(import.meta.url));

/** Write one folder of icons under `public/`. */
function writeIcons(
  folder: string,
  icons: Readonly<Partial<Record<string, () => IPixelImage>>>,
): void {
  const outDir = join(here, "..", "public", folder);
  mkdirSync(outDir, { recursive: true });
  for (const [name, render] of Object.entries(icons)) {
    if (!render) {
      continue;
    }
    const file = join(outDir, `${name}.png`);
    writeFileSync(file, encodePng(render()));
    console.log(`wrote ${file}`);
  }
}

writeIcons("items", ICONS);
writeIcons("spells", SPELL_ICON_SPRITES);
writeIcons("strikes", STRIKE_ICON_SPRITES);
writeIcons("effects", EFFECT_ICON_SPRITES);

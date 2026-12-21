// block-appearance.ts
//
// How each block type looks: the geometry of its shape (a unit cube, the
// crossed sprite planes of a plant, a pile of small stones) and the material
// of each of its variants. Geometries are shared module singletons — every
// instanced mesh, held-item model and placement ghost draws the same
// buffers — while materials are created per caller (they are cheap, and
// callers dispose what they create).

import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  DodecahedronGeometry,
  DoubleSide,
  IcosahedronGeometry,
  MeshStandardMaterial,
  PlaneGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  BLOCK_SIZE,
  getBlockTypeDefinition,
  isLeafBlockType,
  isPortalBlockType,
  type BlockShape,
  type BlockType,
} from "@lorahworld/common/Blocks";
import {
  BERRY_COLOR,
  BLOCK_TYPE_COLORS,
  BUSH_FOLIAGE_COLOR,
  CAMPFIRE_FLAME_COLOR,
  CAMPFIRE_FLAME_CORE_COLOR,
  CAMPFIRE_FLAME_EMISSIVE_INTENSITY,
  CAMPFIRE_LOG_COLOR,
  CAMPFIRE_STONE_COLOR,
  ICE_OPACITY,
  LEAVES_OPACITY,
  STILL_WATER_OPACITY,
  PORTAL_EMISSIVE_COLOR,
  PORTAL_EMISSIVE_INTENSITY,
  PORTAL_OPACITY,
  DUNGEON_PORTAL_EMISSIVE_COLOR,
  DUNGEON_PORTAL_EMISSIVE_INTENSITY,
  DUNGEON_GATE_EMISSIVE_INTENSITY,
  FORGE_WALL_EMISSIVE_INTENSITY,
  CASTLE_WALL_EMISSIVE_INTENSITY,
  WIZARD_TOTEM_EMISSIVE_INTENSITY,
  isDemonstone,
} from "./block-colors";
import {
  getBlockFaceTexture,
  getCrossSpriteTexture,
} from "../textures/texture-factory";
import { paintGeometry } from "./paint-geometry";
import { createPumpkinGeometry } from "./pumpkin-geometry";
import { createNestGeometry, createNestMaterial } from "./nest-block-appearance";
import {
  hasEndFaceTexture,
  hasPerFaceTextures,
  type BlockFace,
} from "../textures/block-face-textures";
import {
  createCropGeometry,
  createFarmBlockMaterial,
  createTilledSoilGeometry,
} from "./farm-block-appearance";
import { createCastleBlockMaterial, createCastleShapeGeometry } from "./castle-block-appearance";
import { createMasonryBlockMaterial, createMasonryShapeGeometry } from "./masonry-block-appearance";
import { createChestGeometry, createChestMaterial } from "./chest-block-appearance";
import {
  createFenceMaterial,
  createFencePostGeometry,
  createFenceRailGeometry,
  createFenceSectionGeometry,
} from "./fence-block-appearance";
import { createCottageShapeGeometry, createCottageShapeMaterial } from "./cottage-block-appearance";
import { createVillageShapeGeometry, createVillageShapeMaterial } from "./village-block-appearance";
import { createFountainGeometry, createFountainMaterial } from "./fountain-block-appearance";
import { createCottageDecorShapeGeometry, createCottageDecorShapeMaterial } from "./cottage-decor/cottage-decor-block-appearance";
import { createFortressShapeGeometry, createFortressShapeMaterial } from "./fortress/fortress-block-appearance";
import { createBedGeometry, createBedMaterial } from "./bed-block-appearance";
import {
  createPicketFencePostGeometry,
  createPicketFenceRailGeometry,
  createPicketFenceSectionGeometry,
} from "./picket-fence-appearance";
import { withBlockWeather } from "./weather/block-material-weather";
import { setBlockSwayWeights } from "./weather/block-sway-weights";

/**
 * What a block draws with: one material, or — for cubes whose faces differ
 * (a log's bark and end grain) — one per face group of the box geometry,
 * in three.js's group order +x, -x, +y, -y, +z, -z. Materials of a set may
 * be shared between groups (the four sides are one instance), so dispose
 * with {@link disposeBlockMaterial}.
 */
export type BlockMaterial = MeshStandardMaterial | MeshStandardMaterial[];

/** Disposes every distinct material of a block material (set). */
export function disposeBlockMaterial(material: BlockMaterial): void {
  const distinct = new Set(Array.isArray(material) ? material : [material]);
  for (const entry of distinct) {
    entry.dispose();
  }
}

/**
 * Two unit quads crossed at right angles, standing on the origin (y from 0
 * to 1) — the Minecraft plant shape. A unit-wide plane turned to any yaw
 * stays inside the unit cell, so the random per-instance yaw never pokes a
 * tuft into the neighbouring cell.
 */
function createCrossPlanesGeometry(): BufferGeometry {
  const planes: BufferGeometry[] = [Math.PI / 4, -Math.PI / 4].map((yaw) => {
    const plane = new PlaneGeometry(BLOCK_SIZE, BLOCK_SIZE);
    plane.translate(0, BLOCK_SIZE / 2, 0);
    plane.rotateY(yaw);
    return plane;
  });
  const merged = mergeGeometries(planes, false);
  if (!merged) {
    throw new Error("Failed to merge cross plane geometries");
  }
  planes.forEach((plane) => plane.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Three rounded stones of different sizes, flattened a little and resting on
 * the origin plane, all inside the unit cell footprint (the largest stone is
 * 0.18 units in radius, offset well short of the cell edge).
 */
function createRockPileGeometry(): BufferGeometry {
  const stones: BufferGeometry[] = (
    [
      { radius: 0.18, at: [0.06, 0, -0.06] },
      { radius: 0.12, at: [-0.24, 0, 0.14] },
      { radius: 0.1, at: [0.2, 0, 0.2] },
    ] as const
  ).map(({ radius, at }) => {
    const stone = new DodecahedronGeometry(radius, 0);
    // Squash and sink slightly so each stone sits on the ground, not on a point
    stone.scale(1, 0.6, 1);
    stone.translate(at[0], radius * 0.6 * 0.8, at[2]);
    return stone;
  });
  const merged = mergeGeometries(stones, false);
  if (!merged) {
    throw new Error("Failed to merge rock pile geometries");
  }
  stones.forEach((stone) => stone.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/**
 * The foliage of a bush: a few overlapping rounded lumps, squashed a little,
 * making a low shrub that stands on the origin plane and stays inside the
 * unit cell footprint (the widest lump reaches 0.46 from the centre).
 */
const BUSH_FOLIAGE_LUMPS = [
  { radius: 0.34, at: [0, 0.3, 0] },
  { radius: 0.26, at: [0.2, 0.25, 0.12] },
  { radius: 0.24, at: [-0.19, 0.24, -0.14] },
  { radius: 0.22, at: [0.05, 0.27, -0.22] },
  { radius: 0.2, at: [-0.13, 0.28, 0.2] },
] as const;

/** How much the foliage lumps are flattened vertically. */
const BUSH_FOLIAGE_SQUASH = 0.85;

/**
 * Where the berries of a berry bush sit: on the outside of a foliage lump,
 * given as the lump's index and a direction from its centre. Spread around
 * the top and sides so the bush reads as berry-laden from every angle.
 */
const BUSH_BERRIES: readonly { lump: number; direction: readonly [number, number, number] }[] = [
  { lump: 0, direction: [0.2, 1, 0.3] },
  { lump: 0, direction: [-0.7, 0.6, 0.4] },
  { lump: 0, direction: [0.3, 0.5, -0.9] },
  { lump: 1, direction: [0.9, 0.5, 0.4] },
  { lump: 1, direction: [0.4, 0.9, 0.7] },
  { lump: 2, direction: [-0.9, 0.5, -0.3] },
  { lump: 2, direction: [-0.3, 0.8, -0.8] },
  { lump: 3, direction: [0.6, 0.7, -0.6] },
  { lump: 4, direction: [-0.5, 0.8, 0.8] },
];

/** Radius of one berry on a berry bush. */
const BUSH_BERRY_RADIUS = 0.05;

/**
 * A bush (foliage lumps in the foliage green) or a berry bush (the same
 * foliage studded with red berries), merged into one vertex-coloured
 * geometry standing on the origin plane.
 */
function createBushGeometry(berries: boolean): BufferGeometry {
  const parts: BufferGeometry[] = BUSH_FOLIAGE_LUMPS.map(({ radius, at }) => {
    const lump = new IcosahedronGeometry(radius, 1);
    lump.scale(1, BUSH_FOLIAGE_SQUASH, 1);
    lump.translate(at[0], at[1], at[2]);
    return paintGeometry(lump, BUSH_FOLIAGE_COLOR);
  });
  if (berries) {
    for (const { lump, direction } of BUSH_BERRIES) {
      const { radius, at } = BUSH_FOLIAGE_LUMPS[lump]!;
      const length = Math.hypot(direction[0], direction[1], direction[2]);
      const berry = new IcosahedronGeometry(BUSH_BERRY_RADIUS, 0);
      // Sit the berry just proud of the (squashed) lump surface
      berry.translate(
        at[0] + (direction[0] / length) * radius * 0.95,
        at[1] + (direction[1] / length) * radius * BUSH_FOLIAGE_SQUASH * 0.95,
        at[2] + (direction[2] / length) * radius * 0.95,
      );
      parts.push(paintGeometry(berry, BERRY_COLOR));
    }
  }
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error("Failed to merge bush geometries");
  }
  parts.forEach((part) => part.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/** The campfire's logs: two charred lengths crossed on the ground. */
const CAMPFIRE_LOG_LENGTH = 0.66;
const CAMPFIRE_LOG_THICKNESS = 0.11;

/** How many stones ring the fire, and how far out they sit. */
const CAMPFIRE_STONE_COUNT = 7;
const CAMPFIRE_STONE_RING_RADIUS = 0.4;
const CAMPFIRE_STONE_RADIUS = 0.075;

/** The flames: a tall core tongue and two shorter ones leaning off it. */
const CAMPFIRE_FLAMES = [
  { radius: 0.16, height: 0.5, at: [0, 0] },
  { radius: 0.1, height: 0.32, at: [0.11, -0.06] },
  { radius: 0.09, height: 0.28, at: [-0.1, 0.08] },
] as const;
/** How high above the ground the flames rise from (the top of the logs). */
const CAMPFIRE_FLAME_BASE_Y = 0.1;

/**
 * Geometry group indices of the campfire: everything vertex-coloured and
 * matte first, then the flames, which get their own self-lit material.
 */
export const CAMPFIRE_BODY_GROUP = 0;
export const CAMPFIRE_FLAME_GROUP = 1;

/**
 * A campfire: two charred logs crossed on the cell floor inside a ring of
 * small stones, with tongues of flame rising from the crossing. Merged
 * into one geometry of two groups (the matte body, the emissive flames)
 * so an instanced mesh draws a whole camp in two draw calls. Everything
 * stays inside the unit cell footprint and on or above the floor.
 */
function createCampfireGeometry(): BufferGeometry {
  const body: BufferGeometry[] = [];
  for (const yaw of [Math.PI / 4, -Math.PI / 4]) {
    // Non-indexed like the polyhedra, so the parts can be merged
    const log = new BoxGeometry(
      CAMPFIRE_LOG_THICKNESS,
      CAMPFIRE_LOG_THICKNESS,
      CAMPFIRE_LOG_LENGTH,
    ).toNonIndexed();
    log.translate(0, CAMPFIRE_LOG_THICKNESS / 2, 0);
    log.rotateY(yaw);
    body.push(paintGeometry(log, CAMPFIRE_LOG_COLOR));
  }
  for (let i = 0; i < CAMPFIRE_STONE_COUNT; i++) {
    const angle = (i / CAMPFIRE_STONE_COUNT) * Math.PI * 2;
    const stone = new DodecahedronGeometry(CAMPFIRE_STONE_RADIUS, 0);
    stone.scale(1, 0.6, 1);
    // Resting on the ground: the squashed stone's lowest point is 0.6r down
    stone.translate(
      Math.sin(angle) * CAMPFIRE_STONE_RING_RADIUS,
      CAMPFIRE_STONE_RADIUS * 0.6,
      Math.cos(angle) * CAMPFIRE_STONE_RING_RADIUS,
    );
    body.push(paintGeometry(stone, CAMPFIRE_STONE_COLOR));
  }
  const flames: BufferGeometry[] = CAMPFIRE_FLAMES.map(({ radius, height, at }, index) => {
    const flame = new ConeGeometry(radius, height, 6).toNonIndexed();
    flame.translate(at[0], CAMPFIRE_FLAME_BASE_Y + height / 2, at[1]);
    return paintGeometry(
      flame,
      index === 0 ? CAMPFIRE_FLAME_CORE_COLOR : CAMPFIRE_FLAME_COLOR,
    );
  });
  const mergedBody = mergeGeometries(body, false);
  const mergedFlames = mergeGeometries(flames, false);
  if (!mergedBody || !mergedFlames) {
    throw new Error("Failed to merge campfire geometries");
  }
  const merged = mergeGeometries([mergedBody, mergedFlames], true);
  if (!merged) {
    throw new Error("Failed to merge campfire geometry groups");
  }
  [...body, ...flames, mergedBody, mergedFlames].forEach((part) => part.dispose());
  merged.computeBoundingSphere();
  return merged;
}

const geometries: Partial<Record<BlockShape, BufferGeometry>> = {};

/**
 * The shared geometry of a block shape. Cubes are centred on the origin;
 * the other shapes stand on it (their base at y = 0) — see
 * `block-instance-placement.ts` for the matching anchors.
 */
export function getBlockShapeGeometry(shape: BlockShape): BufferGeometry {
  let geometry = geometries[shape];
  if (!geometry) {
    switch (shape) {
      case "cube":
        geometry = new BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
        break;
      case "cross":
        geometry = createCrossPlanesGeometry();
        break;
      case "rock_pile":
        geometry = createRockPileGeometry();
        break;
      case "bush":
        geometry = createBushGeometry(false);
        break;
      case "berry_bush":
        geometry = createBushGeometry(true);
        break;
      case "campfire":
        geometry = createCampfireGeometry();
        break;
      case "pumpkin":
        geometry = createPumpkinGeometry();
        break;
      // The farming shapes live in farm-block-appearance.ts
      case "tilled_soil":
        geometry = createTilledSoilGeometry();
        break;
      case "crop":
        geometry = createCropGeometry();
        break;
      // The castle's furniture lives in castle-block-appearance.ts
      case "carpet":
      case "banner":
      case "throne":
      case "railing":
        geometry = createCastleShapeGeometry(shape)!;
        break;
      // The shaped masonry and the chest live in their own modules
      case "stairs":
      case "battlement":
        geometry = createMasonryShapeGeometry(shape)!;
        break;
      case "chest":
        geometry = createChestGeometry();
        break;
      case "nest":
        geometry = createNestGeometry();
        break;
      // The fence's post; its rails are drawn by FenceRails
      case "fence":
        geometry = createFencePostGeometry();
        break;
      // The cottage furnishings live in cottage-block-appearance.ts
      case "flower_pot":
      case "lantern":
        geometry = createCottageShapeGeometry(shape)!;
        break;
      // The village's window and furniture live in village-block-appearance.ts
      case "window":
      case "table":
      case "chair":
        geometry = createVillageShapeGeometry(shape)!;
        break;
      // The water fountain lives in fountain-block-appearance.ts
      case "fountain":
        geometry = createFountainGeometry();
        break;
      // The cottagecore decorations live in cottage-decor/
      case "candles":
      case "basket":
      case "tea_table":
      case "trellis":
        geometry = createCottageDecorShapeGeometry(shape)!;
        break;
      // The picket fence's post; its rails and pickets are drawn by FenceRails
      case "picket_fence":
        geometry = createPicketFencePostGeometry();
        break;
      // The castle's portcullis, banner, armour, weapon rack and ivy live in fortress/
      case "portcullis":
      case "wall_banner":
      case "armor_stand":
      case "weapon_rack":
      case "ivy":
        geometry = createFortressShapeGeometry(shape)!;
        break;
      // The bed lives in bed-block-appearance.ts
      case "bed":
        geometry = createBedGeometry();
        break;
    }
    // How far each vertex sways in the wind (see weather/block-sway-weights.ts)
    geometries[shape] = setBlockSwayWeights(geometry, shape);
  }
  return geometry;
}

/** The fence shapes: the oak fence's and the white picket fence's. */
type FenceShape = Extract<BlockShape, "fence" | "picket_fence">;

const fenceRailGeometries: Partial<Record<FenceShape, BufferGeometry>> = {};
const fenceSectionGeometries: Partial<Record<FenceShape, BufferGeometry>> = {};

/**
 * A fence shape's run between posts, a block long along +x (see
 * `fence-rails.ts`): the oak fence's rail pair, the picket fence's rails
 * with their pickets.
 */
export function getFenceRailGeometry(shape: FenceShape = "fence"): BufferGeometry {
  return (fenceRailGeometries[shape] ??= setBlockSwayWeights(
    shape === "fence" ? createFenceRailGeometry() : createPicketFenceRailGeometry(),
    shape,
  ));
}

/**
 * The geometry a block is drawn with held in the hand or dropped on the
 * ground: its shape's, but for a fence — a post alone there would read as
 * a stick — a little section of fence, two posts and their rails.
 */
export function getBlockItemGeometry(shape: BlockShape): BufferGeometry {
  if (shape !== "fence" && shape !== "picket_fence") {
    return getBlockShapeGeometry(shape);
  }
  return (fenceSectionGeometries[shape] ??= setBlockSwayWeights(
    shape === "fence" ? createFenceSectionGeometry() : createPicketFenceSectionGeometry(),
    shape,
  ));
}

/**
 * Whether instances of a shape throw shadows: cut-out sprites (plants,
 * crops) would throw square ones, tilled soil and carpet lie flat on the
 * ground, and ivy lies flat on a wall.
 */
export function doesBlockShapeCastShadow(shape: BlockShape): boolean {
  return (
    shape !== "cross" && shape !== "crop" && shape !== "tilled_soil" && shape !== "carpet" && shape !== "ivy"
  );
}

/**
 * A fresh material (set) for one variant of a block type. Textured cubes
 * carry their pixel-art face texture (white tint, so the texture shows as
 * authored) — one material per face where the faces differ, see
 * {@link BlockMaterial}; untextured ones (the portal) their flat colour;
 * plants their cut-out sprite; stones a flat-shaded rock grey; bushes their
 * baked-in vertex colours (foliage green, berry red), a pumpkin its
 * smooth-shaded ones (orange rind, green stem); a campfire its
 * vertex-coloured logs and stones plus a self-lit material for its flames
 * (one per geometry group, see {@link CAMPFIRE_FLAME_GROUP}). Ice is a
 * little translucent and glossy, still water more of both, and a wizard
 * totem's runes glow. The fence's oak comes from fence-block-appearance.ts.
 * The farming blocks (tilled soil, crops, the bee hive, whose variant is its
 * growth stage) come from farm-block-appearance.ts, the castle's carpet,
 * banners and throne from castle-block-appearance.ts, the stairs and
 * battlements (stone bricks, cut in cell space) from
 * masonry-block-appearance.ts, the chest's oak, iron and brass from
 * chest-block-appearance.ts, the flower pot's terracotta and the
 * lantern's iron and glowing glass from cottage-block-appearance.ts, and
 * the window's oak and clear glass and the table's and chair's oak from
 * village-block-appearance.ts, and the fountain's stone and glossy water
 * from fountain-block-appearance.ts, and the castle's portcullis, banner,
 * armour, weapon rack and ivy from fortress/, and the bed's oak and wool
 * from bed-block-appearance.ts.
 */
export function createBlockMaterial(
  block_type: BlockType,
  variant: number = 0,
): BlockMaterial {
  // Every block material sways and wets in the weather (weather/), patched
  // here once so the warm-up's materials match the world's
  return withBlockWeather(createUnweatheredBlockMaterial(block_type, variant), block_type);
}

function createUnweatheredBlockMaterial(block_type: BlockType, variant: number): BlockMaterial {
  const farm = createFarmBlockMaterial(block_type, variant);
  if (farm) {
    return farm;
  }
  const { shape } = getBlockTypeDefinition(block_type);
  const castle = createCastleBlockMaterial(block_type, shape);
  if (castle) {
    return castle;
  }
  const masonry = createMasonryBlockMaterial(block_type, shape);
  if (masonry) {
    return masonry;
  }
  if (shape === "chest") {
    return createChestMaterial();
  }
  if (shape === "nest") {
    return createNestMaterial();
  }
  if (shape === "fence") {
    return createFenceMaterial();
  }
  const cottage = createCottageShapeMaterial(shape);
  if (cottage) {
    return cottage;
  }
  const village = createVillageShapeMaterial(shape);
  if (village) {
    return village;
  }
  if (shape === "fountain") {
    return createFountainMaterial();
  }
  if (shape === "picket_fence") {
    // White paint baked into its vertices, flat-shaded like the oak fence
    return createFenceMaterial();
  }
  const decor = createCottageDecorShapeMaterial(shape);
  if (decor) {
    return decor;
  }
  const fortress = createFortressShapeMaterial(shape);
  if (fortress) {
    return fortress;
  }
  if (shape === "bed") {
    return createBedMaterial();
  }
  if (shape === "cross") {
    return new MeshStandardMaterial({
      map: getCrossSpriteTexture(block_type, variant),
      // Cut the sky out of the sprite instead of blending it: alpha-tested
      // geometry needs no sorting and never shows a see-through halo.
      alphaTest: 0.5,
      transparent: false,
      side: DoubleSide,
      roughness: 1,
    });
  }
  if (shape === "rock_pile") {
    return new MeshStandardMaterial({
      color: new Color(BLOCK_TYPE_COLORS[block_type]),
      roughness: 0.9,
      flatShading: true,
    });
  }
  if (shape === "bush" || shape === "berry_bush") {
    return new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      flatShading: true,
    });
  }
  if (shape === "pumpkin") {
    // Smooth-shaded so the ribs swell rather than facet; a little sheen
    // on the rind
    return new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.6,
    });
  }
  if (shape === "campfire") {
    const materials: MeshStandardMaterial[] = [];
    materials[CAMPFIRE_BODY_GROUP] = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      flatShading: true,
    });
    materials[CAMPFIRE_FLAME_GROUP] = new MeshStandardMaterial({
      vertexColors: true,
      // The flames are lit by their own colour: white emissive scaled by
      // the vertex colours through the (absent) emissive map is not a
      // thing, so glow the flame colour and let the yellow core read
      // brighter through its albedo.
      emissive: new Color(CAMPFIRE_FLAME_COLOR),
      emissiveIntensity: CAMPFIRE_FLAME_EMISSIVE_INTENSITY,
      roughness: 1,
      flatShading: true,
    });
    return materials;
  }
  const isLeaves: boolean = isLeafBlockType(block_type);
  const isPortal: boolean = isPortalBlockType(block_type);
  const isIce: boolean = block_type === "ICE";
  const isWater: boolean = block_type === "STILL_WATER";
  const opacity: number = isLeaves
    ? LEAVES_OPACITY
    : isPortal
      ? PORTAL_OPACITY
      : isIce
        ? ICE_OPACITY
        : isWater
          ? STILL_WATER_OPACITY
          : 1;
  const faceMaterial = (face: BlockFace): MeshStandardMaterial => {
    const map = getBlockFaceTexture(block_type, face);
    const material = new MeshStandardMaterial({
      color: map ? new Color("#FFFFFF") : new Color(BLOCK_TYPE_COLORS[block_type]),
      map,
      // Ice is glossy, still water glossier; the portal glassy; everything else matte
      roughness: isPortal ? 0.4 : isIce ? 0.3 : isWater ? 0.12 : 0.95,
      transparent: opacity < 1,
      opacity,
    });
    if (isPortal) {
      // Self-lit so gateways glow through the night (see block-colors.ts);
      // a dungeon rift burns crimson
      const isRift: boolean = block_type === "DUNGEON_PORTAL";
      material.emissive = new Color(isRift ? DUNGEON_PORTAL_EMISSIVE_COLOR : PORTAL_EMISSIVE_COLOR);
      material.emissiveIntensity = isRift
        ? DUNGEON_PORTAL_EMISSIVE_INTENSITY
        : PORTAL_EMISSIVE_INTENSITY;
    }
    if (block_type === "DUNGEON_GATE" && map) {
      // The rift stone's runes glow, like the wizard totem's
      material.emissive = new Color("#FFFFFF");
      material.emissiveMap = map;
      material.emissiveIntensity = DUNGEON_GATE_EMISSIVE_INTENSITY;
    }
    if ((block_type === "FORGE_WALL" || isDemonstone(block_type)) && map) {
      // The forge's basalt still glows along its seams, demonstone along its mortar
      material.emissive = new Color("#FFFFFF");
      material.emissiveMap = map;
      material.emissiveIntensity =
        block_type === "FORGE_WALL" ? FORGE_WALL_EMISSIVE_INTENSITY : CASTLE_WALL_EMISSIVE_INTENSITY;
    }
    if (block_type === "WIZARD_TOTEM" && map) {
      // The runes glow: the face texture doubles as the emissive map, so
      // its bright runes shine and its dark stone does not
      material.emissive = new Color("#FFFFFF");
      material.emissiveMap = map;
      material.emissiveIntensity = WIZARD_TOTEM_EMISSIVE_INTENSITY;
    }
    return material;
  };
  if (!hasPerFaceTextures(block_type)) {
    return faceMaterial("side");
  }
  // BoxGeometry face groups: +x, -x, +y (top), -y (bottom), +z (the front), -z
  const side = faceMaterial("side");
  const end = hasEndFaceTexture(block_type) ? faceMaterial("end") : side;
  return [side, side, faceMaterial("top"), faceMaterial("bottom"), end, end];
}

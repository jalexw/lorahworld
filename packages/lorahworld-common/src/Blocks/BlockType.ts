/**
 * Every kind of voxel block that can exist in the world — either generated
 * with the terrain (tree trunks, canopies) or placed by players on the block
 * grid. Block types are data, like item types and spells: adding one is a
 * registry entry here (plus a colour/texture entry in the client's block
 * appearance modules), not a new code path.
 */
export const BLOCK_TYPES = [
  "DIRT",
  "SAND",
  "STONE",
  "WOOD_LOG",
  "LEAVES",
  "PORTAL",
  "TALL_GRASS",
  "FLOWER",
  "STONES",
  "BUSH",
  "BERRY_BUSH",
] as const satisfies readonly string[];

export type BlockType = (typeof BLOCK_TYPES)[number];

export function isValidBlockType(value: unknown): value is BlockType {
  return (
    typeof value === "string" &&
    (BLOCK_TYPES as readonly string[]).includes(value)
  );
}

/**
 * How a block fills its lattice cell. Every block occupies exactly one cell
 * for the purposes of the block grid (placement, breaking, persistence), but
 * not every block *looks* like a cube:
 *
 * - `cube`: a full unit cube filling the cell.
 * - `cross`: two crossed vertical sprite planes rising from the cell floor —
 *   the Minecraft-style plant shape used for grass tufts and flowers.
 * - `rock_pile`: a few small stones scattered on the cell floor.
 * - `bush`: a rounded, leafy shrub of a few foliage lumps standing on the
 *   cell floor.
 * - `berry_bush`: the same shrub, studded with ripe berries.
 *
 * Shape is presentation: the client's block renderer picks its geometry from
 * it. Collision comes from `solid` alone, and every non-cubic shape is
 * non-solid — a decoration you walk through, never a ledge you stand on.
 */
export const BLOCK_SHAPES = [
  "cube",
  "cross",
  "rock_pile",
  "bush",
  "berry_bush",
] as const satisfies readonly string[];

export type BlockShape = (typeof BLOCK_SHAPES)[number];

export interface IBlockTypeDefinition {
  readonly block_type: BlockType;
  readonly display_name: string;
  readonly description: string;
  /** How the block fills its cell visually (see {@link BlockShape}). */
  readonly shape: BlockShape;
  /**
   * Solid blocks contribute their column top to the shared ground height
   * sampler: players (and mobs) stand on them and collide with their sides.
   * Non-solid blocks (leaves) are decoration — bodies pass straight through,
   * which is what lets players walk beneath tree canopies in a physics
   * engine that treats the world as a heightfield.
   */
  readonly solid: boolean;
}

export const BLOCK_TYPE_DEFINITIONS: Record<BlockType, IBlockTypeDefinition> = {
  DIRT: {
    block_type: "DIRT",
    display_name: "Dirt Block",
    description: "A humble clod of earth. The bedrock of every great castle.",
    shape: "cube",
    solid: true,
  },
  SAND: {
    block_type: "SAND",
    display_name: "Sand Block",
    description: "Sun-bleached sand scooped from a beach or desert dune.",
    shape: "cube",
    solid: true,
  },
  STONE: {
    block_type: "STONE",
    display_name: "Stone Block",
    description: "Quarried stone. Found beneath the dirt wherever cliffs show.",
    shape: "cube",
    solid: true,
  },
  WOOD_LOG: {
    block_type: "WOOD_LOG",
    display_name: "Wood Log",
    description: "A rough-hewn log, the same timber forest trees grow from.",
    shape: "cube",
    solid: true,
  },
  LEAVES: {
    block_type: "LEAVES",
    display_name: "Leaves",
    description:
      "A rustling clump of foliage. Too flimsy to stand on — bodies pass right through.",
    shape: "cube",
    solid: false,
  },
  // Deliberately non-solid: a portal teleports whoever *overlaps* its cell
  // (see GameState/simulation/detect-portal-contacts.ts), so bodies must be
  // able to step into it rather than being held out by the heightfield.
  PORTAL: {
    block_type: "PORTAL",
    display_name: "Portal Block",
    description:
      "A shimmering gateway attuned to another world. Step into it to travel there.",
    shape: "cube",
    solid: false,
  },
  TALL_GRASS: {
    block_type: "TALL_GRASS",
    display_name: "Tall Grass",
    description:
      "A tuft of wild grass swaying on the plains. Walk straight through it.",
    shape: "cross",
    solid: false,
  },
  FLOWER: {
    block_type: "FLOWER",
    display_name: "Wildflower",
    description:
      "A wildflower nodding on its stem, in whichever colour the meadow felt like that day.",
    shape: "cross",
    solid: false,
  },
  STONES: {
    block_type: "STONES",
    display_name: "Stones",
    description:
      "A scattering of loose stones. Small enough to step over without breaking stride.",
    shape: "rock_pile",
    solid: false,
  },
  BUSH: {
    block_type: "BUSH",
    display_name: "Bush",
    description:
      "A leafy shrub rooted in the plains and forests. Nothing on it to eat — push straight through the foliage.",
    shape: "bush",
    solid: false,
  },
  BERRY_BUSH: {
    block_type: "BERRY_BUSH",
    display_name: "Berry Bush",
    description:
      "A shrub heavy with ripe berries. Break it to gather them — the first food a wanderer finds.",
    shape: "berry_bush",
    solid: false,
  },
};

export function getBlockTypeDefinition(
  block_type: BlockType,
): IBlockTypeDefinition {
  const definition: IBlockTypeDefinition | undefined =
    BLOCK_TYPE_DEFINITIONS[block_type];
  if (!definition) {
    throw new Error(`Unknown block type: ${block_type}`);
  }
  return definition;
}

export function listBlockTypeDefinitions(): IBlockTypeDefinition[] {
  return BLOCK_TYPES.map((block_type) => getBlockTypeDefinition(block_type));
}

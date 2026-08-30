/**
 * Every kind of voxel block that can exist in the world — either generated
 * with the terrain (tree trunks, canopies) or placed by players on the block
 * grid. Block types are data, like item types and spells: adding one is a
 * registry entry here (plus a color entry in the client's block renderer),
 * not a new code path.
 */
export const BLOCK_TYPES = [
  "DIRT",
  "SAND",
  "STONE",
  "WOOD_LOG",
  "LEAVES",
  "PORTAL",
] as const satisfies readonly string[];

export type BlockType = (typeof BLOCK_TYPES)[number];

export function isValidBlockType(value: unknown): value is BlockType {
  return (
    typeof value === "string" &&
    (BLOCK_TYPES as readonly string[]).includes(value)
  );
}

export interface IBlockTypeDefinition {
  readonly block_type: BlockType;
  readonly display_name: string;
  readonly description: string;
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
    solid: true,
  },
  SAND: {
    block_type: "SAND",
    display_name: "Sand Block",
    description: "Sun-bleached sand scooped from a beach or desert dune.",
    solid: true,
  },
  STONE: {
    block_type: "STONE",
    display_name: "Stone Block",
    description: "Quarried stone. Found beneath the dirt wherever cliffs show.",
    solid: true,
  },
  WOOD_LOG: {
    block_type: "WOOD_LOG",
    display_name: "Wood Log",
    description: "A rough-hewn log, the same timber forest trees grow from.",
    solid: true,
  },
  LEAVES: {
    block_type: "LEAVES",
    display_name: "Leaves",
    description:
      "A rustling clump of foliage. Too flimsy to stand on — bodies pass right through.",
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

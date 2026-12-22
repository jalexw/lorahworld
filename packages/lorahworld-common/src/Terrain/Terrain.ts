/**
 * The walkable (and cliff-face) surface materials. GRASS / OCEAN / STONE /
 * SAND / DIRT are the temperate set; SNOW blankets the cold biomes, ICE is a
 * frozen ocean, GRAVEL a cold stony shore, DRY_GRASS the sun-scorched
 * savanna, AUTUMN_GRASS the autumn forest's grass strewn with fallen
 * leaves, and COBBLESTONE the worn paving of a town's square and streets.
 * Append only: a smooth tile's column codes index this list. Every type has a pixel-art texture recipe on the client.
 */
export const TERRAIN_TYPES = [
  "GRASS",
  "OCEAN",
  "STONE",
  "SAND",
  "DIRT",
  "SNOW",
  "ICE",
  "GRAVEL",
  "DRY_GRASS",
  "AUTUMN_GRASS",
  "COBBLESTONE",
] as const satisfies readonly string[];
import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

export type TerrainType = (typeof TERRAIN_TYPES)[number];

export function isValidTerrainTypeId(val: string): val is TerrainType {
  if (typeof val !== "string") return false;
  return (
    TERRAIN_TYPES satisfies readonly string[] as readonly string[]
  ).includes(val);
}

export function createTerrainTypeIdSchema(z: typeof zod) {
  return z.string().refine(isValidTerrainTypeId);
}

/**
 * The geometry shapes a terrain definition can take:
 * - "flat": a level rectangle of ground
 * - "shallow_ramp": a gently inclined rectangle (walkable slope)
 * - "steep_ramp": a sharply inclined rectangle (still walkable, but steeper)
 * - "cliff": a vertical rock face between two surfaces at different heights
 * - "heightfield": smooth, rolling ground — a grid of vertex heights one
 *   block apart, bilinear in between — optionally under water
 */
export const TERRAIN_GEOMETRY_TYPES = [
  "flat",
  "shallow_ramp",
  "steep_ramp",
  "cliff",
  "heightfield",
] as const satisfies readonly string[];

export type TerrainGeometryType = (typeof TERRAIN_GEOMETRY_TYPES)[number];

/**
 * Compass directions on the world grid:
 * - "north" points towards -z
 * - "south" points towards +z
 * - "east" points towards +x
 * - "west" points towards -x
 */
export const TERRAIN_DIRECTIONS = [
  "north",
  "east",
  "south",
  "west",
] as const satisfies readonly string[];

export type TerrainDirection = (typeof TERRAIN_DIRECTIONS)[number];

export function oppositeTerrainDirection(
  direction: TerrainDirection,
): TerrainDirection {
  switch (direction) {
    case "north":
      return "south";
    case "south":
      return "north";
    case "east":
      return "west";
    case "west":
      return "east";
  }
}

export function createTerrainDirectionSchema(z: typeof zod) {
  return z.enum(TERRAIN_DIRECTIONS);
}

function createBaseTerrainFields(z: typeof zod) {
  const positionSchema = z.tuple([z.number(), z.number(), z.number()]);
  return {
    type: z.literal("terrain"),
    terrain_type: createTerrainTypeIdSchema(z),
    id: z.string().uuid(),
    /** Footprint extent along the x axis */
    width: z.number().nonnegative(),
    /** Footprint extent along the z axis */
    length: z.number().nonnegative(),
    /**
     * Minimum-x/minimum-z corner of the footprint.
     * The y component is the base surface height.
     */
    origin: positionSchema,
  };
}

export function createFlatTerrainDefinitionSchema(z: typeof zod) {
  return z
    .object({
      ...createBaseTerrainFields(z),
      geometry_type: z.literal("flat"),
    })
    .strict();
}

function createRampTerrainDefinitionSchema<
  TGeometry extends "shallow_ramp" | "steep_ramp",
>(z: typeof zod, geometry_type: TGeometry) {
  return z
    .object({
      ...createBaseTerrainFields(z),
      geometry_type: z.literal(geometry_type),
      /**
       * Direction in which the ramp surface gains height. The edge of the
       * footprint on the opposite side sits at origin[1]; the edge on this
       * side sits at origin[1] + rise.
       */
      ascending: createTerrainDirectionSchema(z),
      /** Total height gained from the low edge to the high edge */
      rise: z.number().positive(),
    })
    .strict();
}

export function createShallowRampTerrainDefinitionSchema(z: typeof zod) {
  return createRampTerrainDefinitionSchema(z, "shallow_ramp");
}

export function createSteepRampTerrainDefinitionSchema(z: typeof zod) {
  return createRampTerrainDefinitionSchema(z, "steep_ramp");
}

/**
 * A cliff is a vertical face along a line segment on the world grid. One of
 * width/length is 0: the face runs along the x axis when length === 0 and
 * along the z axis when width === 0. The bottom edge runs from origin[1] (at
 * the segment start) to base_end (at the segment end); the top edge runs from
 * top_start to top_end. This allows trapezoid faces so cliffs can seal the gap
 * between flat tiles and ramps exactly.
 */
export function createCliffTerrainDefinitionSchema(z: typeof zod) {
  return z
    .object({
      ...createBaseTerrainFields(z),
      geometry_type: z.literal("cliff"),
      /** Outward normal of the face (points towards the lower ground) */
      facing: createTerrainDirectionSchema(z),
      /** Bottom edge height at the end of the segment */
      base_end: z.number(),
      /** Top edge height at the start of the segment */
      top_start: z.number(),
      /** Top edge height at the end of the segment */
      top_end: z.number(),
    })
    .strict();
}

/**
 * The water standing over a heightfield tile: a level surface wherever the
 * ground dips beneath it (shallow where it barely does, deep where it falls
 * away). Frozen water is a sheet of ice at that level which is walked on
 * rather than waded through.
 */
export function createTerrainWaterSchema(z: typeof zod) {
  return z
    .object({
      /** World height of the water's surface. */
      level: z.number(),
      /** Whether the surface is frozen over into walkable ice. */
      frozen: z.boolean(),
      /**
       * The footprint's block columns (j × width + i) where the water is
       * the other way from `frozen`: floes of ice on open water, open
       * leads through an ice sheet — so where a frozen sea meets an open
       * one the ice breaks up raggedly instead of along the tile's edge.
       */
      frozen_exceptions: z.array(z.number().int().nonnegative()).optional(),
    })
    .strict();
}

/**
 * A patch of another surface on a heightfield tile: the block columns
 * (j × width + i) whose ground shows `terrain_type` rather than the tile's
 * own — a neighbouring biome's ground straggling over the border, so
 * biomes mix along their edges rather than meeting in a straight line.
 */
export function createHeightfieldSurfacePatchSchema(z: typeof zod) {
  return z
    .object({
      terrain_type: createTerrainTypeIdSchema(z),
      cells: z.array(z.number().int().nonnegative()),
    })
    .strict();
}

/**
 * Smooth ground: the height at every lattice vertex of the footprint, one
 * block apart, bilinearly interpolated in between (see
 * `heightfield/heightfield-grid.ts`). `width` and `length` are whole blocks
 * and `origin` sits on the lattice; `origin[1]` is the lowest height inside
 * the footprint. Neighbouring tiles share their border vertices, so the
 * ground runs on across tile borders without a seam.
 *
 * `heights` is row-major (rows along z) over a grid one vertex wider than
 * the footprint on every side — (width + 3) × (length + 3) values — so the
 * ring just outside the footprint (the neighbours' vertices) is at hand for
 * shading the border smoothly; only the footprint's own vertices are ground.
 */
export function createHeightfieldTerrainDefinitionSchema(z: typeof zod) {
  return z
    .object({
      ...createBaseTerrainFields(z),
      geometry_type: z.literal("heightfield"),
      heights: z.array(z.number()),
      /** The water over the tile, or null where there is none. */
      water: createTerrainWaterSchema(z).nullable(),
      /**
       * Columns showing another surface than `terrain_type` (each column
       * in at most one patch; absent where the whole tile is its own).
       */
      surface_patches: z.array(createHeightfieldSurfacePatchSchema(z)).optional(),
    })
    .strict();
}

export function createTerrainDefinitionSchema(z: typeof zod) {
  return z.discriminatedUnion("geometry_type", [
    createFlatTerrainDefinitionSchema(z),
    createShallowRampTerrainDefinitionSchema(z),
    createSteepRampTerrainDefinitionSchema(z),
    createCliffTerrainDefinitionSchema(z),
    createHeightfieldTerrainDefinitionSchema(z),
  ]);
}

export type TerrainDefinition = zod.infer<
  ReturnType<typeof createTerrainDefinitionSchema>
>;

export type FlatTerrainDefinition = zod.infer<
  ReturnType<typeof createFlatTerrainDefinitionSchema>
>;

export type ShallowRampTerrainDefinition = zod.infer<
  ReturnType<typeof createShallowRampTerrainDefinitionSchema>
>;

export type SteepRampTerrainDefinition = zod.infer<
  ReturnType<typeof createSteepRampTerrainDefinitionSchema>
>;

export type RampTerrainDefinition =
  | ShallowRampTerrainDefinition
  | SteepRampTerrainDefinition;

export type CliffTerrainDefinition = zod.infer<
  ReturnType<typeof createCliffTerrainDefinitionSchema>
>;

export type HeightfieldTerrainDefinition = zod.infer<
  ReturnType<typeof createHeightfieldTerrainDefinitionSchema>
>;

export type TerrainWater = zod.infer<ReturnType<typeof createTerrainWaterSchema>>;

export type HeightfieldSurfacePatch = zod.infer<
  ReturnType<typeof createHeightfieldSurfacePatchSchema>
>;

/** Terrain definitions players can stand on (everything except cliff faces) */
export type SurfaceTerrainDefinition =
  | FlatTerrainDefinition
  | RampTerrainDefinition
  | HeightfieldTerrainDefinition;

export function isSurfaceTerrainDefinition(
  terrain: TerrainDefinition,
): terrain is SurfaceTerrainDefinition {
  return terrain.geometry_type !== "cliff";
}

export function isHeightfieldTerrainDefinition(
  terrain: TerrainDefinition,
): terrain is HeightfieldTerrainDefinition {
  return terrain.geometry_type === "heightfield";
}

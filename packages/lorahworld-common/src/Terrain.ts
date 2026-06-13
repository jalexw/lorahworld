export const TERRAIN_TYPES = [
  "GRASS",
  "OCEAN",
  "STONE",
] as const satisfies readonly string[];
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
 */
export const TERRAIN_GEOMETRY_TYPES = [
  "flat",
  "shallow_ramp",
  "steep_ramp",
  "cliff",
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

export function createTerrainDefinitionSchema(z: typeof zod) {
  return z.discriminatedUnion("geometry_type", [
    createFlatTerrainDefinitionSchema(z),
    createShallowRampTerrainDefinitionSchema(z),
    createSteepRampTerrainDefinitionSchema(z),
    createCliffTerrainDefinitionSchema(z),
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

/** Terrain definitions players can stand on (everything except cliff faces) */
export type SurfaceTerrainDefinition =
  | FlatTerrainDefinition
  | RampTerrainDefinition;

export function isSurfaceTerrainDefinition(
  terrain: TerrainDefinition,
): terrain is SurfaceTerrainDefinition {
  return terrain.geometry_type !== "cliff";
}

export function createOnLoadTerrainEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("onLoadTerrain"),
      terrain: createTerrainDefinitionSchema(z).array().readonly(),
    })
    .required({
      type: true,
      terrain: true,
    })
    .strict();
}

export type OnLoadTerrainEvent = zod.infer<
  ReturnType<typeof createOnLoadTerrainEventSchema>
>;

export function createQueryTerrainRequestSchema(z: typeof zod) {
  const chunkCoords = z.tuple([z.number().int(), z.number().int()]);
  return z
    .object({
      type: z.literal("queryTerrain"),
      ranges: z
        .object({
          min: chunkCoords,
          max: chunkCoords,
        })
        .required({ min: true, max: true })
        .strict()
        .refine(
          (range) =>
            range.min[0] <= range.max[0] && range.min[1] <= range.max[1],
          "Coordinates for minimum of range must be lower than coordinates for max of range!",
        )
        .array()
        .nonempty()
        .readonly(),
    })
    .required({
      type: true,
      ranges: true,
    })
    .strict();
}

export type QueryTerrainRequest = zod.infer<
  ReturnType<typeof createQueryTerrainRequestSchema>
>;

// tutorial-ids.ts
//
// The tutorial world's names, with no imports of their own, so the terrain
// generator registry can reach the tutorial's generator without pulling the
// world definitions in mid-load (see tutorial-world.ts for what they mean).

/** The tutorial world's id (reserved: nothing else may use it). */
export const TUTORIAL_WORLD_ID = "tutorial" as const satisfies string;

/** What the tutorial world is called (its `worlds` row's name). */
export const TUTORIAL_WORLD_NAME = "Tutorial Vale" as const satisfies string;

/** The generator that lays the vale out (see `tutorial-terrain-generator.ts`). */
export const TUTORIAL_TERRAIN_GENERATOR_ID = "tutorial_v1" as const satisfies string;

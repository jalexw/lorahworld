// contact-shadow-placement.ts
//
// Where a body's contact shadow lies: the soft dark patch on the ground
// right under a character or a mob, which is what makes it stand *on* the
// world rather than float over it. The sun's real shadows are a graphics
// setting (off by default, and on Low the characters throw none), so this
// is the grounding every player gets: found from the loaded world with a
// few lookups — the terrain under the feet and the nearest solid block
// below them — never from a shadow map.
//
// The patch lies on whichever is higher, tilts with smooth ground, grows
// and fades as the body rises off it (a jump, a fall), and is gone a few
// blocks up. Pure: the world's lookups are injected, and the result is
// written into the `out` it is given.

/** How many cells beneath the feet are searched for a block to stand the shadow on. */
export const CONTACT_SHADOW_MAX_DROP = 6 as const satisfies number;
/** The height over the ground at which the shadow has faded away. */
export const CONTACT_SHADOW_FADE_HEIGHT = 5 as const satisfies number;
/** How much wider the shadow gets per unit of height over the ground. */
export const CONTACT_SHADOW_SPREAD_PER_UNIT = 0.14 as const satisfies number;
/** How far over the surface the patch is drawn, clear of its depth. */
export const CONTACT_SHADOW_LIFT = 0.025 as const satisfies number;
/** The steepest ground the patch tilts to (rise over run); beyond it, it lies flat. */
export const CONTACT_SHADOW_MAX_SLOPE = 1.5 as const satisfies number;
/** The patch is this many times the body's own radius across (a soft edge needs room). */
export const CONTACT_SHADOW_RADIUS_SCALE = 1.5 as const satisfies number;

/** What the shadow needs to know of the world. */
export interface IContactShadowWorld {
  /** The terrain's surface height at (x, z). */
  sampleTerrainHeight: (x: number, z: number) => number;
  /** Whether the lattice cell (x, y, z) holds a solid block. */
  isSolidBlockAt: (x: number, y: number, z: number) => boolean;
}

export interface IContactShadowPlacement {
  /** False when there is nothing to draw (too high, no ground). */
  visible: boolean;
  /** The centre of the patch, lifted clear of the surface. */
  x: number;
  y: number;
  z: number;
  /** Unit normal of the surface it lies on. */
  normal_x: number;
  normal_y: number;
  normal_z: number;
  /** The patch's radius, in world units. */
  radius: number;
  /** How dark it is, in [0, 1], before the scene's own strength. */
  opacity: number;
}

export function createContactShadowPlacement(): IContactShadowPlacement {
  return { visible: false, x: 0, y: 0, z: 0, normal_x: 0, normal_y: 1, normal_z: 0, radius: 0, opacity: 0 };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * The top of the nearest solid block at or beneath the feet within
 * `CONTACT_SHADOW_MAX_DROP` cells, or null. A body standing *in* a solid
 * cell (on a stair, a slab) gets that cell's top, which the caller holds
 * down to the feet.
 */
export function findBlockTopBelow(
  x: number,
  y: number,
  z: number,
  isSolidBlockAt: IContactShadowWorld["isSolidBlockAt"],
): number | null {
  const cell_x: number = Math.floor(x);
  const cell_z: number = Math.floor(z);
  // A hair up, so feet resting exactly on a block's top start in the cell above it
  const top_cell: number = Math.floor(y + 1e-3);
  for (let cell_y = top_cell; cell_y >= top_cell - CONTACT_SHADOW_MAX_DROP; cell_y--) {
    if (isSolidBlockAt(cell_x, cell_y, cell_z)) {
      return cell_y + 1;
    }
  }
  return null;
}

/**
 * Place the contact shadow of a body whose feet are at (x, y, z) and whose
 * own radius is `body_radius`. Returns `out`.
 */
export function placeContactShadow(
  x: number,
  y: number,
  z: number,
  body_radius: number,
  world: IContactShadowWorld,
  out: IContactShadowPlacement,
): IContactShadowPlacement {
  out.visible = false;
  out.opacity = 0;
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || !(body_radius > 0)) {
    return out;
  }
  const terrain: number = world.sampleTerrainHeight(x, z);
  const block: number | null = findBlockTopBelow(x, y, z, world.isSolidBlockAt);
  const on_terrain: boolean = block === null || terrain >= block;
  // Never above the feet: a body inside a stair's cell, or wading, casts at its feet
  const ground: number = Math.min(y, on_terrain ? terrain : (block as number));
  if (!Number.isFinite(ground)) {
    return out;
  }
  const height: number = y - ground;
  const fade: number = 1 - smoothstep(0, CONTACT_SHADOW_FADE_HEIGHT, height);
  if (fade <= 0.002) {
    return out;
  }

  let slope_x: number = 0;
  let slope_z: number = 0;
  if (on_terrain && ground === terrain) {
    // The ground's tilt from the heights either side; a step or a cliff lies flat
    const reach: number = Math.max(0.25, body_radius * 0.6);
    const dx: number =
      (world.sampleTerrainHeight(x + reach, z) - world.sampleTerrainHeight(x - reach, z)) / (2 * reach);
    const dz: number =
      (world.sampleTerrainHeight(x, z + reach) - world.sampleTerrainHeight(x, z - reach)) / (2 * reach);
    if (Math.abs(dx) <= CONTACT_SHADOW_MAX_SLOPE && Math.abs(dz) <= CONTACT_SHADOW_MAX_SLOPE) {
      slope_x = dx;
      slope_z = dz;
    }
  }
  const length: number = Math.hypot(slope_x, 1, slope_z);
  out.normal_x = -slope_x / length;
  out.normal_y = 1 / length;
  out.normal_z = -slope_z / length;

  out.visible = true;
  out.x = x + out.normal_x * CONTACT_SHADOW_LIFT;
  out.y = ground + out.normal_y * CONTACT_SHADOW_LIFT;
  out.z = z + out.normal_z * CONTACT_SHADOW_LIFT;
  out.radius = body_radius * CONTACT_SHADOW_RADIUS_SCALE * (1 + CONTACT_SHADOW_SPREAD_PER_UNIT * height);
  out.opacity = fade;
  return out;
}

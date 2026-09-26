// point-light-pool.ts
//
// Which glowing things get one of the scene's few real point lights. three.js
// compiles the number of point lights into every lit material's shader (and
// into the key of every other one), so a light mounting or unmounting (a
// campfire streaming in, a wizard's staff, a fireball, an impact flash)
// recompiled every lit program in view — hundreds of milliseconds, and
// several times over when a garrison showed up. The scene instead keeps a
// fixed pool of always-mounted point lights and lends them, frame by frame,
// to the sources that matter most to the viewer; a slot with nobody to light
// sits at intensity zero. How many of the pool's lights are in the scene
// follows demand in a few fixed sizes (`point-light-pool-activity.ts`), and
// the shader warm-up compiles every size, so the light count only ever
// takes values whose shaders already exist.
//
// This module is the pure part: ranking the sources and easing lights between
// them so a handover fades instead of popping. `PointLightPool.tsx` feeds it
// from the frame loop.

/** How many point lights the pool has; at most this many are lit at once. */
export const POINT_LIGHT_POOL_SIZE = 4 as const satisfies number;

/**
 * How long a pooled light takes to fade fully in for a newly lit source and
 * fully out for one it leaves. Fading in is quick, so a blast's flash still
 * flashes; fading out a little slower, so a handover never pops.
 */
export const POINT_LIGHT_FADE_IN_SECONDS = 0.08 as const satisfies number;
export const POINT_LIGHT_FADE_OUT_SECONDS = 0.15 as const satisfies number;

/**
 * A lit light keeps its slot unless a rival is at least this much (in world
 * units of {@link pointLightScore}) better, so two similar sources never
 * trade the slot back and forth every frame.
 */
export const POINT_LIGHT_HANDOVER_MARGIN = 2 as const satisfies number;

/**
 * Sources whose lit sphere lies farther than this from the viewer are not
 * worth a light: the glow they would throw is lost in the fog.
 */
export const POINT_LIGHT_RELEVANCE_MARGIN = 32 as const satisfies number;

/** One source asking for a light this frame. */
export interface IPointLightCandidate {
  /** Stable id of the source for as long as it is registered. */
  id: number;
  /** Distance from the viewer to the source, in world units. */
  viewer_distance: number;
  /** How far the source's light reaches (three.js `distance`). */
  reach: number;
  /** The source's current intensity; a dark source never takes a slot. */
  intensity: number;
}

/** One pooled light: whom it is lent to and how far it has faded in. */
export interface IPointLightSlot {
  /** The source this light follows, or null while the slot is free. */
  source_id: number | null;
  /** 0 (dark) to 1 (the source's full intensity). */
  weight: number;
}

export function createPointLightSlots(count: number): IPointLightSlot[] {
  return Array.from({ length: Math.max(0, count) }, () => ({
    source_id: null,
    weight: 0,
  }));
}

/**
 * How badly a source wants a light: the viewer's distance from the edge of
 * the source's lit sphere (negative while inside it). Lower is better, so a
 * campfire you stand beside outranks a staff across the clearing, and a
 * bright, far-reaching fire outranks a faint glow at the same distance.
 */
export function pointLightScore(candidate: IPointLightCandidate): number {
  return candidate.viewer_distance - candidate.reach;
}

/**
 * The ids of the sources that should be lit, best first, at most `limit`.
 * Sources already holding a slot (`lit`) get the handover margin, and dark
 * or out-of-range sources are skipped.
 */
export function choosePointLightSources(
  candidates: readonly IPointLightCandidate[],
  lit: ReadonlySet<number>,
  limit: number,
): number[] {
  const ranked: { id: number; score: number }[] = [];
  for (const candidate of candidates) {
    const score: number = pointLightScore(candidate);
    if (candidate.intensity <= 0 || score > POINT_LIGHT_RELEVANCE_MARGIN) {
      continue;
    }
    ranked.push({
      id: candidate.id,
      score: lit.has(candidate.id) ? score - POINT_LIGHT_HANDOVER_MARGIN : score,
    });
  }
  ranked.sort((a, b) => a.score - b.score || a.id - b.id);
  return ranked.slice(0, Math.max(0, limit)).map((entry) => entry.id);
}

/**
 * Advance the pool by one frame, in place: lights lent to a chosen source
 * fade in, the rest fade out and free their slot once dark, and chosen
 * sources without a light take a free slot (starting dark, so they fade in
 * too). A chosen source waits for a slot while every light is still busy
 * fading out, which is what keeps a handover from ever popping. Only the
 * first `usable` slots are lent; a source in a later one fades out there
 * (and back in lower down) — how the pool empties lights it is removing.
 */
export function stepPointLightSlots(
  slots: IPointLightSlot[],
  chosen: readonly number[],
  deltaSeconds: number,
  fadeInSeconds: number = POINT_LIGHT_FADE_IN_SECONDS,
  fadeOutSeconds: number = POINT_LIGHT_FADE_OUT_SECONDS,
  usable: number = slots.length,
): void {
  const delta: number = Math.max(0, deltaSeconds);
  const fadeIn: number = fadeInSeconds > 0 ? delta / fadeInSeconds : 1;
  const fadeOut: number = fadeOutSeconds > 0 ? delta / fadeOutSeconds : 1;
  const wanted = new Set<number>(chosen);
  const placed = new Set<number>();
  for (const [index, slot] of slots.entries()) {
    if (slot.source_id === null) {
      continue;
    }
    if (
      index < usable &&
      wanted.has(slot.source_id) &&
      !placed.has(slot.source_id)
    ) {
      placed.add(slot.source_id);
      slot.weight = Math.min(1, slot.weight + fadeIn);
      continue;
    }
    slot.weight = Math.max(0, slot.weight - fadeOut);
    if (slot.weight === 0) {
      slot.source_id = null;
    }
  }
  for (const id of chosen) {
    if (placed.has(id)) {
      continue;
    }
    const free: IPointLightSlot | undefined = slots.find(
      (slot, index) => index < usable && slot.source_id === null,
    );
    if (!free) {
      return;
    }
    free.source_id = id;
    free.weight = Math.min(1, fadeIn);
    placed.add(id);
  }
}

/** The ids currently holding a slot. */
export function litPointLightSources(
  slots: readonly IPointLightSlot[],
): Set<number> {
  const lit = new Set<number>();
  for (const slot of slots) {
    if (slot.source_id !== null) {
      lit.add(slot.source_id);
    }
  }
  return lit;
}

/** How many leading slots it takes to cover every slot still lent out. */
export function litPointLightExtent(slots: readonly IPointLightSlot[]): number {
  let extent = 0;
  slots.forEach((slot, index) => {
    if (slot.source_id !== null) {
      extent = index + 1;
    }
  });
  return extent;
}

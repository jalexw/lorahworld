// splash-particles.ts
//
// The spray a splash throws up: droplets flung up and out from where a
// body broke the surface, arcing back down under gravity and gone once
// they fall back into the water. A fixed-size pool, so a crowd wading never
// grows it without bound. Pure: randomness is injected.

import type { ISplash } from "./splashes";

/** The most droplets in flight at once (the oldest give way). */
export const MAX_SPLASH_DROPLETS = 320 as const satisfies number;

/** Downward pull on the droplets, world units per second squared. */
export const SPLASH_DROPLET_GRAVITY = -14 as const satisfies number;

export interface ISplashDroplet {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** The water's surface it falls back into. */
  level: number;
  /** Seconds it has flown. */
  age: number;
  /** Its edge length, world units. */
  size: number;
}

/** How many droplets a splash throws: a plunge many, a wading step a few. */
export function splashDropletCount(splash: Pick<ISplash, "kind" | "strength">): number {
  return splash.kind === "plunge"
    ? Math.round(14 + splash.strength * 26)
    : Math.round(3 + splash.strength * 5);
}

/** Throw a splash's droplets into the pool. */
export function spawnSplashDroplets(
  droplets: ISplashDroplet[],
  splash: ISplash,
  random: () => number = Math.random,
): void {
  const count = splashDropletCount(splash);
  const lift = splash.kind === "plunge" ? 3 + splash.strength * 3 : 1.6 + splash.strength * 1.5;
  const spread = splash.kind === "plunge" ? 1.6 : 0.9;
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const outward = (0.3 + random() * 0.7) * spread;
    const radius = random() * 0.35;
    droplets.push({
      x: splash.x + Math.sin(angle) * radius,
      y: splash.level + 0.02,
      z: splash.z + Math.cos(angle) * radius,
      vx: Math.sin(angle) * outward,
      vy: lift * (0.55 + random() * 0.45),
      vz: Math.cos(angle) * outward,
      level: splash.level,
      age: 0,
      size: 0.05 + random() * 0.05,
    });
  }
  if (droplets.length > MAX_SPLASH_DROPLETS) {
    droplets.splice(0, droplets.length - MAX_SPLASH_DROPLETS);
  }
}

/** Fly every droplet on by `delta_seconds`, dropping those back in the water. */
export function stepSplashDroplets(droplets: ISplashDroplet[], delta_seconds: number): void {
  let kept = 0;
  for (const droplet of droplets) {
    droplet.vy += SPLASH_DROPLET_GRAVITY * delta_seconds;
    droplet.x += droplet.vx * delta_seconds;
    droplet.y += droplet.vy * delta_seconds;
    droplet.z += droplet.vz * delta_seconds;
    droplet.age += delta_seconds;
    if (droplet.y >= droplet.level - 0.05 || droplet.vy > 0) {
      droplets[kept++] = droplet;
    }
  }
  droplets.length = kept;
}

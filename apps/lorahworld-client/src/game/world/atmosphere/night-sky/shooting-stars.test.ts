import { describe, expect, test } from "bun:test";
import { getNightIndex } from "./night-index";
import {
  MAX_ACTIVE_SHOOTING_STARS,
  METEOR_SHOWER_NIGHTS_ONE_IN,
  METEOR_SHOWER_RATE_MULTIPLIER,
  SHOOTING_STARS_PER_MINUTE,
  SHOOTING_STAR_LANES,
  SHOOTING_STAR_MAX_DURATION_MS,
  SHOOTING_STAR_MAX_LENGTH,
  SHOOTING_STAR_MIN_DURATION_MS,
  SHOOTING_STAR_MIN_ELEVATION,
  SHOOTING_STAR_MIN_LENGTH,
  SHOOTING_STAR_SLOT_MS,
  createShootingStar,
  getShootingStarsPerMinute,
  isMeteorShowerNight,
  isMeteorShowerNightIndex,
  rollShootingStar,
  sampleShootingStars,
  writeMeteorShowerRadiant,
  type IShootingStar,
} from "./shooting-stars";

const DAY = 1_800_000;
const SEED = 0x1234abcd;

function nightWhere(shower: boolean, seed: number = SEED): number {
  for (let night = 1; night < 1000; night++) {
    if (isMeteorShowerNightIndex(night, seed) === shower) {
      return night;
    }
  }
  throw new Error("no such night");
}

/**
 * Every meteor rolled over `slots` slots of ordinary nights (or of shower
 * nights), and the nights they fell on.
 */
function rollNights(
  shower: boolean,
  slots: number,
  seed: number = SEED,
): { stars: IShootingStar[]; nights: number[] } {
  const stars: IShootingStar[] = [];
  const nights: number[] = [];
  let counted = 0;
  for (let slot = 0; counted < slots; slot++) {
    const night = getNightIndex(slot * SHOOTING_STAR_SLOT_MS, DAY);
    if (isMeteorShowerNightIndex(night, seed) !== shower) {
      continue;
    }
    counted++;
    for (let lane = 0; lane < SHOOTING_STAR_LANES; lane++) {
      const star = createShootingStar();
      if (rollShootingStar(slot, lane, DAY, seed, star)) {
        stars.push(star);
        nights.push(night);
      }
    }
  }
  return { stars, nights };
}

describe("the night index", () => {
  test("holds from one sunset to the next", () => {
    expect(getNightIndex(0, DAY)).toBe(0);
    expect(getNightIndex(0.49 * DAY, DAY)).toBe(0);
    expect(getNightIndex(0.5 * DAY, DAY)).toBe(1);
    expect(getNightIndex(0.75 * DAY, DAY)).toBe(1);
    expect(getNightIndex(1.2 * DAY, DAY)).toBe(1);
    expect(getNightIndex(1.5 * DAY, DAY)).toBe(2);
  });
});

describe("meteor showers", () => {
  test("about one night in METEOR_SHOWER_NIGHTS_ONE_IN is a shower, the same for every player", () => {
    let showers = 0;
    const nights = 1200;
    for (let night = 0; night < nights; night++) {
      if (isMeteorShowerNightIndex(night, SEED)) {
        showers++;
      }
    }
    expect(showers / nights).toBeGreaterThan(1 / METEOR_SHOWER_NIGHTS_ONE_IN - 0.04);
    expect(showers / nights).toBeLessThan(1 / METEOR_SHOWER_NIGHTS_ONE_IN + 0.04);
    const night = nightWhere(true);
    expect(isMeteorShowerNight((night - 0.25) * DAY, DAY, SEED)).toBeTrue();
    expect(getShootingStarsPerMinute((night - 0.25) * DAY, DAY, SEED)).toBe(
      SHOOTING_STARS_PER_MINUTE * METEOR_SHOWER_RATE_MULTIPLIER,
    );
  });

  test("a shower runs at many times the rate of an ordinary night", () => {
    const slots = 20_000;
    const ordinary = rollNights(false, slots).stars.length;
    const shower = rollNights(true, slots).stars.length;
    const expected = (SHOOTING_STARS_PER_MINUTE * slots * SHOOTING_STAR_SLOT_MS) / 60_000;
    expect(ordinary).toBeGreaterThan(expected * 0.8);
    expect(ordinary).toBeLessThan(expected * 1.2);
    // Fewer than the full multiple: meteors that would start below the band are dropped
    expect(shower / ordinary).toBeGreaterThan(METEOR_SHOWER_RATE_MULTIPLIER * 0.5);
  });

  test("a shower's meteors all fly out from its radiant", () => {
    const { stars, nights } = rollNights(true, 4000);
    expect(stars.length).toBeGreaterThan(10);
    for (const [index, star] of stars.entries()) {
      const radiant = writeMeteorShowerRadiant(nights[index]!, SEED, { x: 0, y: 0, z: 0 });
      expect(Math.hypot(radiant.x, radiant.y, radiant.z)).toBeCloseTo(1);
      const towardRadiant =
        star.tangent_x * radiant.x + star.tangent_y * radiant.y + star.tangent_z * radiant.z;
      expect(towardRadiant).toBeLessThan(0);
    }
  });
});

describe("shooting stars", () => {
  const { stars } = rollNights(false, 40_000);

  test("start above the horizon band and fly along the sky", () => {
    expect(stars.length).toBeGreaterThan(100);
    for (const star of stars) {
      expect(Math.hypot(star.start_x, star.start_y, star.start_z)).toBeCloseTo(1);
      expect(Math.hypot(star.tangent_x, star.tangent_y, star.tangent_z)).toBeCloseTo(1);
      const along = star.start_x * star.tangent_x + star.start_y * star.tangent_y + star.start_z * star.tangent_z;
      expect(Math.abs(along)).toBeLessThan(1e-9);
      expect(star.start_y).toBeGreaterThanOrEqual(Math.sin(SHOOTING_STAR_MIN_ELEVATION) - 1e-9);
      // Ordinary meteors always head down the sky
      expect(star.tangent_y).toBeLessThan(0);
    }
  });

  test("burn for under a slot, over a bounded stretch of sky, at bounded brightness", () => {
    for (const star of stars) {
      expect(star.duration_ms).toBeGreaterThanOrEqual(SHOOTING_STAR_MIN_DURATION_MS);
      expect(star.duration_ms).toBeLessThanOrEqual(SHOOTING_STAR_MAX_DURATION_MS);
      expect(star.duration_ms).toBeLessThan(SHOOTING_STAR_SLOT_MS);
      expect(star.length).toBeGreaterThanOrEqual(SHOOTING_STAR_MIN_LENGTH);
      expect(star.length).toBeLessThanOrEqual(SHOOTING_STAR_MAX_LENGTH);
      expect(star.brightness).toBeGreaterThan(0);
      expect(star.brightness).toBeLessThanOrEqual(1);
    }
  });

  test("everyone sampling the same clock sees the same meteors, and another world others", () => {
    const night = nightWhere(true);
    const a = Array.from({ length: MAX_ACTIVE_SHOOTING_STARS }, createShootingStar);
    const b = Array.from({ length: MAX_ACTIVE_SHOOTING_STARS }, createShootingStar);
    let seen = 0;
    let differs = false;
    for (let t = (night - 0.4) * DAY; t < (night - 0.4) * DAY + 120_000; t += 37) {
      const count = sampleShootingStars(t, DAY, SEED, a);
      expect(sampleShootingStars(t, DAY, SEED, b)).toBe(count);
      for (let i = 0; i < count; i++) {
        expect(b[i]).toEqual(a[i]!);
        expect(a[i]!.progress).toBeGreaterThanOrEqual(0);
        expect(a[i]!.progress).toBeLessThan(1);
      }
      seen += count;
      const other = sampleShootingStars(t, DAY, SEED ^ 0x55aa, b);
      differs ||= other !== count || (count > 0 && b[0]!.start_x !== a[0]!.start_x);
    }
    expect(seen).toBeGreaterThan(0);
    expect(differs).toBeTrue();
  });

  test("several can burn at once, never more than the records hold", () => {
    const night = nightWhere(true);
    const out = Array.from({ length: MAX_ACTIVE_SHOOTING_STARS }, createShootingStar);
    let most = 0;
    for (let t = (night - 0.4) * DAY; t < (night - 0.4) * DAY + 600_000; t += 50) {
      most = Math.max(most, sampleShootingStars(t, DAY, SEED, out));
    }
    expect(most).toBeGreaterThanOrEqual(2);
    expect(most).toBeLessThanOrEqual(MAX_ACTIVE_SHOOTING_STARS);
    const two = out.slice(0, 2);
    for (let t = (night - 0.4) * DAY; t < (night - 0.4) * DAY + 60_000; t += 50) {
      expect(sampleShootingStars(t, DAY, SEED, two)).toBeLessThanOrEqual(2);
    }
  });
});

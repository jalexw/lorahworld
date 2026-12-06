import { beforeEach, describe, expect, test } from "bun:test";
import useGraphicsSettingsStore from "./useGraphicsSettingsStore";
import {
  DEFAULT_LENS_FLARE_ENABLED,
  DEFAULT_SHADOW_QUALITY,
  DEFAULT_SHADOWS_ENABLED,
  defaultBloomEnabled,
  getShadowTexelSize,
  SHADOW_QUALITY_SETTINGS,
  shadowQualitySchema,
  type ShadowQuality,
} from "@/lib/GraphicsSettings";
import { DEFAULT_RESOLUTION_SCALE, type ResolutionScale } from "@/lib/ResolutionScale";

describe("useGraphicsSettingsStore", () => {
  beforeEach(() => {
    useGraphicsSettingsStore.getState().setShadows(DEFAULT_SHADOWS_ENABLED);
    useGraphicsSettingsStore.getState().setShadowQuality(DEFAULT_SHADOW_QUALITY);
    useGraphicsSettingsStore.getState().setResolutionScale(DEFAULT_RESOLUTION_SCALE);
    useGraphicsSettingsStore.getState().setBloom(defaultBloomEnabled(false));
    useGraphicsSettingsStore.getState().setLensFlare(DEFAULT_LENS_FLARE_ENABLED);
  });

  test("the resolution follows the frame rate by default, and only takes known scales", () => {
    expect(useGraphicsSettingsStore.getState().resolutionScale).toBe("auto");
    useGraphicsSettingsStore.getState().setResolutionScale("75");
    useGraphicsSettingsStore.getState().setResolutionScale("33" as unknown as ResolutionScale);
    expect(useGraphicsSettingsStore.getState().resolutionScale).toBe("75");
  });

  test("shadows are off by default, at medium quality", () => {
    expect(useGraphicsSettingsStore.getState().shadows).toBe(false);
    expect(useGraphicsSettingsStore.getState().shadowQuality).toBe("medium");
  });

  test("stores the shadows toggle and quality", () => {
    useGraphicsSettingsStore.getState().setShadows(true);
    useGraphicsSettingsStore.getState().setShadowQuality("high");
    expect(useGraphicsSettingsStore.getState().shadows).toBe(true);
    expect(useGraphicsSettingsStore.getState().shadowQuality).toBe("high");
  });

  test("bloom and the lens flare are on by default where there is a mouse, and can be turned off", () => {
    // bun has no DOM: the store reads the device as one with a mouse
    expect(useGraphicsSettingsStore.getState().bloom).toBe(true);
    expect(useGraphicsSettingsStore.getState().lensFlare).toBe(true);
    useGraphicsSettingsStore.getState().setBloom(false);
    useGraphicsSettingsStore.getState().setLensFlare(false);
    expect(useGraphicsSettingsStore.getState().bloom).toBe(false);
    expect(useGraphicsSettingsStore.getState().lensFlare).toBe(false);
  });

  test("only takes booleans for the toggles", () => {
    useGraphicsSettingsStore.getState().setBloom("yes" as unknown as boolean);
    useGraphicsSettingsStore.getState().setLensFlare(1 as unknown as boolean);
    expect(useGraphicsSettingsStore.getState().bloom).toBe(false);
    expect(useGraphicsSettingsStore.getState().lensFlare).toBe(false);
  });

  test("ignores qualities outside the schema", () => {
    useGraphicsSettingsStore.getState().setShadowQuality("low");
    useGraphicsSettingsStore.getState().setShadowQuality("ultra" as unknown as ShadowQuality);
    expect(useGraphicsSettingsStore.getState().shadowQuality).toBe("low");
  });
});

describe("bloom's default", () => {
  test("is off on touch-first devices, whose GPUs have the least room for extra passes", () => {
    expect(defaultBloomEnabled(true)).toBe(false);
    expect(defaultBloomEnabled(false)).toBe(true);
  });
});

describe("shadow qualities", () => {
  test("every quality is a power-of-two map over a 40-60 unit square", () => {
    for (const quality of shadowQualitySchema.options) {
      const { map_size, extent } = SHADOW_QUALITY_SETTINGS[quality];
      expect(Math.log2(map_size) % 1).toBe(0);
      expect(extent).toBeGreaterThanOrEqual(40);
      expect(extent).toBeLessThanOrEqual(60);
    }
  });

  test("better qualities have finer texels", () => {
    expect(getShadowTexelSize("high")).toBeLessThan(getShadowTexelSize("medium"));
    expect(getShadowTexelSize("medium")).toBeLessThan(getShadowTexelSize("low"));
    // A block (1 unit) spans tens of texels even at the lowest quality
    expect(1 / getShadowTexelSize("low")).toBeGreaterThan(20);
  });
});

import { beforeEach, describe, expect, test } from "bun:test";
import useGraphicsSettingsStore from "./useGraphicsSettingsStore";
import {
  DEFAULT_SHADOW_QUALITY,
  DEFAULT_SHADOWS_ENABLED,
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

  test("ignores qualities outside the schema", () => {
    useGraphicsSettingsStore.getState().setShadowQuality("low");
    useGraphicsSettingsStore.getState().setShadowQuality("ultra" as unknown as ShadowQuality);
    expect(useGraphicsSettingsStore.getState().shadowQuality).toBe("low");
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

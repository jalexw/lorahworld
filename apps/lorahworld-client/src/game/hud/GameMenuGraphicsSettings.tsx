"use client";

// GameMenuGraphicsSettings.tsx
//
// The game menu's graphics settings: the resolution the game draws at
// (Auto by default — fewer pixels while the GPU cannot keep up, see
// `lib/ResolutionScale.ts` and `game/resolution/` — with what Auto is
// drawing at shown beside it), shadows from the sun and the moon (off by
// default — they cost every lit pixel a shadow lookup and draw the world a
// second time from the light), and, while they are on, how sharp and how
// far they reach. Switching shadows recompiles every lit shader, so the
// game compiles the new set before it switches
// (`shaders/ShaderWarmupController.tsx`); the quality only resizes the
// shadow map. Then the two finishing touches: bloom — bright things glowing
// into what is round them (`game/bloom/`), on by default except on
// touch-first devices — and the sun's lens flare.

import type { ReactElement } from "react";
import {
  Checkbox,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@schemavaults/ui";
import useGraphicsSettingsStore from "@/stores/useGraphicsSettingsStore";
import useAutoPixelRatioStore from "@/stores/useAutoPixelRatioStore";
import { SHADOW_QUALITY_LABELS, shadowQualitySchema } from "@/lib/GraphicsSettings";
import {
  basePixelRatio,
  RESOLUTION_SCALE_LABELS,
  resolutionScaleSchema,
} from "@/lib/ResolutionScale";
import useDevicePixelRatio from "@/hooks/useDevicePixelRatio";

/** What Auto is drawing at, as a share of the full resolution (null at full). */
function useAutoResolutionShare(): number | null {
  const device: number = useDevicePixelRatio();
  const ratio: number | null = useAutoPixelRatioStore((store) => store.ratio);
  if (ratio === null) {
    return null;
  }
  const share: number = Math.round((ratio / basePixelRatio(device)) * 100);
  return share < 100 ? share : null;
}

function GameMenuGraphicsSettings(): ReactElement {
  const shadows = useGraphicsSettingsStore((store) => store.shadows);
  const setShadows = useGraphicsSettingsStore((store) => store.setShadows);
  const shadowQuality = useGraphicsSettingsStore((store) => store.shadowQuality);
  const setShadowQuality = useGraphicsSettingsStore((store) => store.setShadowQuality);
  const resolutionScale = useGraphicsSettingsStore((store) => store.resolutionScale);
  const setResolutionScale = useGraphicsSettingsStore((store) => store.setResolutionScale);
  const bloom = useGraphicsSettingsStore((store) => store.bloom);
  const setBloom = useGraphicsSettingsStore((store) => store.setBloom);
  const lensFlare = useGraphicsSettingsStore((store) => store.lensFlare);
  const setLensFlare = useGraphicsSettingsStore((store) => store.setLensFlare);
  const autoShare: number | null = useAutoResolutionShare();

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-semibold border-b pb-1">Graphics</h3>
      <div className="flex flex-row justify-between items-center">
        <Label htmlFor="graphics-resolution" className="flex flex-col gap-1">
          Resolution
          {resolutionScale === "auto" && autoShare !== null && (
            <span className="text-xs font-normal text-muted-foreground">Drawing at {autoShare}%</span>
          )}
        </Label>
        <Select
          value={resolutionScale}
          onValueChange={(value: string): void => {
            const parsed = resolutionScaleSchema.safeParse(value);
            if (parsed.success) {
              setResolutionScale(parsed.data);
            }
          }}
        >
          <SelectTrigger
            id="graphics-resolution"
            className="w-[180px] hover:cursor-pointer pointer-events-auto"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {resolutionScaleSchema.options.map((scale) => (
              <SelectItem value={scale} key={scale} className="hover:cursor-pointer">
                {RESOLUTION_SCALE_LABELS[scale]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-row justify-between items-center">
        <Label htmlFor="graphics-shadows">Shadows</Label>
        <Checkbox
          id="graphics-shadows"
          name="graphics-shadows"
          checked={shadows}
          onCheckedChange={(checked): void => setShadows(checked === true)}
        />
      </div>
      {/* Only shapes the shadows, so it hides while they are off */}
      {shadows && (
        <div className="flex flex-row justify-between items-center">
          <Label htmlFor="graphics-shadow-quality">Shadow Quality</Label>
          <Select
            value={shadowQuality}
            onValueChange={(value: string): void => {
              const parsed = shadowQualitySchema.safeParse(value);
              if (parsed.success) {
                setShadowQuality(parsed.data);
              }
            }}
          >
            <SelectTrigger
              id="graphics-shadow-quality"
              className="w-[180px] hover:cursor-pointer pointer-events-auto"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {shadowQualitySchema.options.map((quality) => (
                <SelectItem value={quality} key={quality} className="hover:cursor-pointer">
                  {SHADOW_QUALITY_LABELS[quality]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="flex flex-row justify-between items-center">
        <Label htmlFor="graphics-bloom">Bloom</Label>
        <Checkbox
          id="graphics-bloom"
          name="graphics-bloom"
          checked={bloom}
          onCheckedChange={(checked): void => setBloom(checked === true)}
        />
      </div>
      <div className="flex flex-row justify-between items-center">
        <Label htmlFor="graphics-lens-flare">Lens Flare</Label>
        <Checkbox
          id="graphics-lens-flare"
          name="graphics-lens-flare"
          checked={lensFlare}
          onCheckedChange={(checked): void => setLensFlare(checked === true)}
        />
      </div>
    </div>
  );
}

export { GameMenuGraphicsSettings };
export default GameMenuGraphicsSettings;

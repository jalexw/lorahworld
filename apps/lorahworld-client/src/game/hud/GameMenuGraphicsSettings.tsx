"use client";

// GameMenuGraphicsSettings.tsx
//
// The game menu's graphics settings: shadows from the sun and the moon
// (off by default — they cost every lit pixel a shadow lookup and draw the
// world a second time from the light), and, while they are on, how sharp
// and how far they reach. Switching shadows recompiles every lit shader, so
// the game compiles the new set before it switches
// (`shaders/ShaderWarmupController.tsx`); the quality only resizes the
// shadow map.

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
import { SHADOW_QUALITY_LABELS, shadowQualitySchema } from "@/lib/GraphicsSettings";

function GameMenuGraphicsSettings(): ReactElement {
  const shadows = useGraphicsSettingsStore((store) => store.shadows);
  const setShadows = useGraphicsSettingsStore((store) => store.setShadows);
  const shadowQuality = useGraphicsSettingsStore((store) => store.shadowQuality);
  const setShadowQuality = useGraphicsSettingsStore((store) => store.setShadowQuality);

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-semibold border-b pb-1">Graphics</h3>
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
    </div>
  );
}

export { GameMenuGraphicsSettings };
export default GameMenuGraphicsSettings;

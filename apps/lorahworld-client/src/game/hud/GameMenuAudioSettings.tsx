"use client";

// GameMenuAudioSettings.tsx
//
// The game menu's sound settings: mute, and the master, music, ambience
// and effects volumes (`useAudioSettingsStore`, persisted). The audio graph
// glides to each change as the slider moves.

import type { ReactElement } from "react";
import { Checkbox, Label, Slider } from "@schemavaults/ui";
import useAudioSettingsStore from "@/stores/useAudioSettingsStore";
import {
  AUDIO_VOLUME_KEYS,
  AUDIO_VOLUME_LABELS,
  formatAudioVolume,
  type AudioVolumeKey,
} from "@/lib/AudioSettings";

/** The sliders move in steps of this many percent. */
const VOLUME_STEP_PERCENT = 5;

function VolumeSlider({ volumeKey, disabled }: { volumeKey: AudioVolumeKey; disabled: boolean }): ReactElement {
  const volume: number = useAudioSettingsStore((store) => store[volumeKey]);
  const setVolume = useAudioSettingsStore((store) => store.setVolume);
  const id = `audio-${volumeKey.replace("_", "-")}`;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className={disabled ? "text-muted-foreground" : undefined}>
        {AUDIO_VOLUME_LABELS[volumeKey]}: {formatAudioVolume(volume)}
      </Label>
      <Slider
        id={id}
        name={id}
        value={[Math.round(volume * 100)]}
        onValueChange={([value]): void => {
          if (typeof value === "number") {
            setVolume(volumeKey, value / 100);
          }
        }}
        min={0}
        max={100}
        step={VOLUME_STEP_PERCENT}
        disabled={disabled}
        className="w-full pointer-events-auto hover:cursor-pointer"
      />
    </div>
  );
}

function GameMenuAudioSettings(): ReactElement {
  const muted: boolean = useAudioSettingsStore((store) => store.muted);
  const setMuted = useAudioSettingsStore((store) => store.setMuted);
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-semibold border-b pb-1">Sound</h3>
      <div className="flex flex-row justify-between items-center">
        <Label htmlFor="audio-muted">Mute All Sound</Label>
        <Checkbox
          id="audio-muted"
          name="audio-muted"
          checked={muted}
          onCheckedChange={(checked): void => setMuted(checked === true)}
        />
      </div>
      {AUDIO_VOLUME_KEYS.map((key) => (
        <VolumeSlider key={key} volumeKey={key} disabled={muted} />
      ))}
    </div>
  );
}

export { GameMenuAudioSettings };
export default GameMenuAudioSettings;

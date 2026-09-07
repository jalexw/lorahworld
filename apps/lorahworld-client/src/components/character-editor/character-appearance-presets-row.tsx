"use client";

import type { ReactElement } from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  cn,
} from "@schemavaults/ui";
import { Check, Sparkles } from "lucide-react";
import CharacterHeadshot from "@/components/character-headshot";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import useApplyCharacterAppearancePreset from "@/components/character-editor/hooks/useApplyCharacterAppearancePreset";
import { characterAppearanceCacheKey } from "@/lib/character-headshot";
import CHARACTER_APPEARANCE_PRESETS, {
  type CharacterAppearancePreset,
} from "@/lib/character-appearance-presets";

function CharacterAppearancePresetCard({
  preset,
  active,
  onSelect,
}: {
  preset: CharacterAppearancePreset;
  /** The editor currently holds exactly this preset's appearance. */
  active: boolean;
  onSelect: (preset: CharacterAppearancePreset) => void;
}): ReactElement {
  return (
    <div
      className={cn(
        "flex items-center gap-4 rounded-md border p-3",
        active && "border-primary",
      )}
    >
      <CharacterHeadshot
        appearance={preset.appearance}
        characterName={preset.name}
        className="h-16 w-16"
      />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{preset.name}</div>
        <p className="text-xs text-muted-foreground">{preset.description}</p>
      </div>
      <Button
        variant={active ? "default" : "outline"}
        size="sm"
        onClick={(e): void => {
          e.preventDefault();
          onSelect(preset);
        }}
        aria-pressed={active}
        className="flex flex-row gap-2 flex-nowrap shrink-0"
      >
        {active && <Check className="h-4 w-4" aria-hidden="true" />}
        {active ? "Selected" : "Use preset"}
      </Button>
    </div>
  );
}

/**
 * Full-width row at the bottom of the editor offering ready-made characters.
 * Choosing one replaces every current editor setting with the preset's
 * appearance (it can still be tweaked afterwards, like any other appearance).
 */
export default function CharacterAppearancePresetsRow(): ReactElement {
  const config = useCharacterEditorConfig();
  const applyPreset = useApplyCharacterAppearancePreset();
  const currentKey: string = characterAppearanceCacheKey(config);

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="w-5 h-5" />
          Presets
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground mt-2">
          Start from a ready-made character. Choosing a preset replaces all of
          the current appearance settings.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {CHARACTER_APPEARANCE_PRESETS.map((preset) => (
            <CharacterAppearancePresetCard
              key={preset.id}
              preset={preset}
              active={characterAppearanceCacheKey(preset.appearance) === currentKey}
              onSelect={applyPreset}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

"use client";

import type { ReactElement } from "react";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import useUpdateCharacterEditorConfig from "@/components/character-editor/hooks/useUpdateCharacterEditorConfig";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Slider,
  TabsContent,
} from "@schemavaults/ui";
import {
  resolveFaceFeatures,
  type IFaceFeatures,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import {
  BLUSH_SLIDER,
  CHEEKBONES_SLIDER,
  FRECKLES_SLIDER,
  EYE_SPACING_SLIDER,
  NOSE_SIZE_SLIDER,
  SMILE_SLIDER,
  type AppearanceNumericRange,
} from "@/lib/character-appearance-options";
import { CHIN_STYLES } from "@/game/character/CharacterModel/face/chin-styles";
import { NOSE_STYLES } from "@/game/character/CharacterModel/face/nose-styles";
import { EAR_STYLES } from "@/game/character/CharacterModel/ears/ear-styles";
import { MOUTH_STYLES } from "@/game/character/CharacterModel/face/mouth-styles";

type Dispatch = ReturnType<typeof useUpdateCharacterEditorConfig>;

interface StyleOption<Id extends string> {
  readonly id: Id;
  readonly label: string;
  readonly description: string;
}

/** A row of buttons, one per style of a face feature (labels from its registry). */
function StyleButtons<Id extends string>({
  label,
  styles,
  value,
  onChange,
}: {
  label: string;
  styles: readonly StyleOption<Id>[];
  value: Id;
  onChange: (id: Id) => void;
}): ReactElement {
  return (
    <div>
      <label className="text-sm font-medium mb-2 block">{label}</label>
      <div className="grid grid-cols-3 gap-2">
        {styles.map((style) => (
          <Button
            key={style.id}
            variant={value === style.id ? "default" : "outline"}
            size="sm"
            title={style.description}
            onClick={() => onChange(style.id)}
          >
            {style.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** A slider for one of the face's numbers, labelled with its value. */
function FeatureSlider({
  label,
  value,
  range,
  format,
  onChange,
}: {
  label: string;
  value: number;
  range: AppearanceNumericRange;
  format: (value: number) => string;
  onChange: (value: number) => void;
}): ReactElement {
  return (
    <div>
      <label className="text-sm font-medium mb-2 block">
        {label}: {format(value)}
      </label>
      <Slider
        value={[value]}
        onValueChange={([next]) => {
          if (next !== undefined) {
            onChange(next);
          }
        }}
        min={range.min}
        max={range.max}
        step={range.step}
        className="w-full"
      />
    </div>
  );
}

function setFeature<Key extends keyof IFaceFeatures>(
  dispatch: Dispatch,
  key: Key,
  value: IFaceFeatures[Key],
): void {
  dispatch(
    (config: PlayerAppearanceDefinition): PlayerAppearanceDefinition => ({
      ...config,
      [key]: value,
    }),
  );
}

/**
 * The editor's face shape controls: the chin, the ears, cheekbones, eye
 * spacing, the cheeks' blush and freckles, the nose and its size, the mouth
 * and its smile. Style buttons walk the
 * client's face registries, so a new style shows up here by itself.
 */
export default function FeaturesTab(): ReactElement {
  const config = useCharacterEditorConfig();
  const dispatch = useUpdateCharacterEditorConfig();
  const face: IFaceFeatures = resolveFaceFeatures(config);
  const percent = (value: number): string => `${Math.round(value * 100)}%`;
  const times = (value: number): string => `${value.toFixed(2)}x`;

  return (
    <TabsContent value="features" className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Face Shape</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <StyleButtons
            label="Chin"
            styles={CHIN_STYLES}
            value={face.chinStyle}
            onChange={(id) => setFeature(dispatch, "chinStyle", id)}
          />
          <StyleButtons
            label="Ears"
            styles={EAR_STYLES}
            value={face.earStyle}
            onChange={(id) => setFeature(dispatch, "earStyle", id)}
          />
          <FeatureSlider
            label="Cheekbones"
            value={face.cheekbones}
            range={CHEEKBONES_SLIDER}
            format={percent}
            onChange={(value) => setFeature(dispatch, "cheekbones", value)}
          />
          <FeatureSlider
            label="Eye Distance"
            value={face.eyeSpacing}
            range={EYE_SPACING_SLIDER}
            format={times}
            onChange={(value) => setFeature(dispatch, "eyeSpacing", value)}
          />
          <FeatureSlider
            label="Blush"
            value={face.blush}
            range={BLUSH_SLIDER}
            format={(value) => (value > 0 ? percent(value) : "none")}
            onChange={(value) => setFeature(dispatch, "blush", value)}
          />
          <FeatureSlider
            label="Freckles"
            value={face.freckles}
            range={FRECKLES_SLIDER}
            format={(value) => (value > 0 ? percent(value) : "none")}
            onChange={(value) => setFeature(dispatch, "freckles", value)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Nose & Mouth</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <StyleButtons
            label="Nose"
            styles={NOSE_STYLES}
            value={face.noseStyle}
            onChange={(id) => setFeature(dispatch, "noseStyle", id)}
          />
          <FeatureSlider
            label="Nose Size"
            value={face.noseSize}
            range={NOSE_SIZE_SLIDER}
            format={times}
            onChange={(value) => setFeature(dispatch, "noseSize", value)}
          />
          <StyleButtons
            label="Mouth"
            styles={MOUTH_STYLES}
            value={face.mouthStyle}
            onChange={(id) => setFeature(dispatch, "mouthStyle", id)}
          />
          <FeatureSlider
            label="Smile"
            value={face.smile}
            range={SMILE_SLIDER}
            format={(value) =>
              value > 0.05 ? `smiling ${percent(value)}` : value < -0.05 ? `frowning ${percent(-value)}` : "neutral"
            }
            onChange={(value) => setFeature(dispatch, "smile", value)}
          />
        </CardContent>
      </Card>
    </TabsContent>
  );
}

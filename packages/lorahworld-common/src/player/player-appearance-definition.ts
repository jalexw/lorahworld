
import type { z as zod } from "zod";
import validHairTypes, { type HairStyle } from "./valid-hair-styles";
import validEyeTypes, { type EyeType } from "./valid-eye-styles";
import validBodyTypes, { type BodyType } from "./valid-body-types";
import { CHARACTER_HEIGHT_SCALE } from "./character-height";
import { migrateRigStyleId, type RigStyleId } from "./rig/RigStyleId";
import {
  BLUSH_RANGE,
  CHEEKBONES_RANGE,
  FRECKLES_RANGE,
  EYE_SPACING_RANGE,
  NOSE_SIZE_RANGE,
  SMILE_RANGE,
  isChinStyle,
  isEarStyle,
  isMouthStyle,
  isNoseStyle,
  type ChinStyle,
  type EarStyle,
  type MouthStyle,
  type NoseStyle,
} from "./face-features";
import CurrentCharacterAppearanceConfigVersion from "./CurrentCharacterAppearanceConfigVersion";

export function createPlayerAppearanceDefinitionSchema(z: typeof zod) {
  const hexColorSchema = z.string()
    .min(4, "Minimum of 4 characters for hex color")
    .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, "Invalid hex color definition!");

  const validEyeType = z.string().refine((str: string): str is EyeType => {
    return ((validEyeTypes satisfies readonly EyeType[] as readonly string[] ).includes(str))
  })

  const validHairStyle = z.string().refine((str: string): str is HairStyle => {
    return ((validHairTypes satisfies readonly HairStyle[] as readonly string[] ).includes(str))
  })

  const validBodyType = z.string().refine((str: string): str is BodyType => {
    return ((validBodyTypes satisfies readonly BodyType[] as readonly string[] ).includes(str))
  })

  // A retired rig style (see `RETIRED_RIG_STYLE_IDS`) is accepted and
  // rewritten to its replacement, so characters saved on it still load
  const validRigStyle = z
    .string()
    .refine((str: string): boolean => migrateRigStyleId(str) !== undefined, {
      message: "Unknown rig style!",
    })
    .transform((str: string): RigStyleId => migrateRigStyleId(str) ?? "classic")

  const validMouthStyle = z.string().refine((str: string): str is MouthStyle => isMouthStyle(str))
  const validNoseStyle = z.string().refine((str: string): str is NoseStyle => isNoseStyle(str))
  const validChinStyle = z.string().refine((str: string): str is ChinStyle => isChinStyle(str))
  const validEarStyle = z.string().refine((str: string): str is EarStyle => isEarStyle(str))

  return z.object({
    version: z.number().finite().int().positive().default(CurrentCharacterAppearanceConfigVersion),
    skinColor: hexColorSchema.optional(),
    hairColor: hexColorSchema.optional(),
    eyeColor: hexColorSchema.optional(),
    bodyScale: z.number().min(0).default(1).optional(),
    headScale: z.number().min(0).default(1).optional(),
    height: z.number()
      .min(CHARACTER_HEIGHT_SCALE.min)
      .max(CHARACTER_HEIGHT_SCALE.max)
      .default(CHARACTER_HEIGHT_SCALE.default)
      .optional(),
    bodyType: validBodyType.optional(),
    // The set of body proportions the rig is drawn with (see `rig/`);
    // absent = the classic rig
    rigStyle: validRigStyle.optional(),
    eyeSize: z.number().min(0.5).max(2).default(1).optional(),
    eyeType: validEyeType.optional(),
    hairStyle: validHairStyle.optional(),
    // The character's *default* outfit colours: what the basic clothes
    // they are granted on their first join are dyed. What a character
    // actually wears comes from their equipment (see `@/Equipment`), so
    // these never paint the rig directly.
    shirtColor: hexColorSchema.optional(),
    pantsColor: hexColorSchema.optional(),
    shoeColor: hexColorSchema.optional(),
    hasGlasses: z.boolean().optional(),
    // The face (see `face-features.ts`); absent = that feature's default
    cheekbones: z.number().min(CHEEKBONES_RANGE.min).max(CHEEKBONES_RANGE.max).optional(),
    eyeSpacing: z.number().min(EYE_SPACING_RANGE.min).max(EYE_SPACING_RANGE.max).optional(),
    mouthStyle: validMouthStyle.optional(),
    smile: z.number().min(SMILE_RANGE.min).max(SMILE_RANGE.max).optional(),
    noseStyle: validNoseStyle.optional(),
    noseSize: z.number().min(NOSE_SIZE_RANGE.min).max(NOSE_SIZE_RANGE.max).optional(),
    chinStyle: validChinStyle.optional(),
    earStyle: validEarStyle.optional(),
    blush: z.number().min(BLUSH_RANGE.min).max(BLUSH_RANGE.max).optional(),
    freckles: z.number().min(FRECKLES_RANGE.min).max(FRECKLES_RANGE.max).optional(),
  }).required({
    version: true
  }).strict()
}

export default createPlayerAppearanceDefinitionSchema;

export type PlayerAppearanceDefinition = zod.infer<ReturnType<typeof createPlayerAppearanceDefinitionSchema>>;

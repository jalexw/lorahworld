
import type { z as zod } from "zod";
import validHairTypes, { type HairStyle } from "./valid-hair-styles";
import validEyeTypes, { type EyeType } from "./valid-eye-styles";
import validBodyTypes, { type BodyType } from "./valid-body-types";
import { CHARACTER_HEIGHT_SCALE } from "./character-height";
import { rigStyleIds, type RigStyleId } from "./rig/RigStyleId";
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

  const validRigStyle = z.string().refine((str: string): str is RigStyleId => {
    return ((rigStyleIds satisfies readonly RigStyleId[] as readonly string[] ).includes(str))
  })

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
    hasGlasses: z.boolean().optional()
  }).required({
    version: true
  }).strict()
}

export default createPlayerAppearanceDefinitionSchema;

export type PlayerAppearanceDefinition = zod.infer<ReturnType<typeof createPlayerAppearanceDefinitionSchema>>;

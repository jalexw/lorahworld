
import type { z } from "zod";
import validHairTypes, { type HairStyle } from "./valid-hair-styles";
import validEyeTypes, { type EyeType } from "./valid-eye-styles";

export function createPlayerAppearanceDefinitionSchema(zod: typeof z) {
  const hexColorSchema = zod.string()
    .min(4, "Minimum of 4 characters for hex color")
    .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, "Invalid hex color definition!");

  const validEyeType = zod.string().refine((str: string): str is EyeType => {
    return ((validEyeTypes satisfies readonly EyeType[] as readonly string[] ).includes(str))
  })

  const validHairStyle = zod.string().refine((str: string): str is HairStyle => {
    return ((validHairTypes satisfies readonly HairStyle[] as readonly string[] ).includes(str))
  })

  return zod.object({
    skinColor: hexColorSchema.optional(),
    hairColor: hexColorSchema.optional(),
    eyeColor: hexColorSchema.optional(),
    bodyScale: zod.number().min(0).default(1).optional(),
    headScale: zod.number().min(0).default(1).optional(),
    eyeSize: zod.number().min(0.5).max(2).default(1).optional(),
    eyeType: validEyeType.optional(),
    hairStyle: validHairStyle.optional(),
    shirtColor: hexColorSchema.optional(),
    pantsColor: hexColorSchema.optional(),
    shoeColor: hexColorSchema.optional(),
    hasGlasses: zod.boolean().optional()
  }).strict()
}

export default createPlayerAppearanceDefinitionSchema;

export type PlayerAppearanceDefinition = z.infer<ReturnType<typeof createPlayerAppearanceDefinitionSchema>>;

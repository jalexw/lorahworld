import validHairTypes from "./valid-hair-styles";
import validEyeTypes from "./valid-eye-styles";
export function createPlayerAppearanceDefinitionSchema(z) {
    const hexColorSchema = z.string()
        .min(4, "Minimum of 4 characters for hex color")
        .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, "Invalid hex color definition!");
    const validEyeType = z.string().refine((str) => {
        return (validEyeTypes.includes(str));
    });
    const validHairStyle = z.string().refine((str) => {
        return (validHairTypes.includes(str));
    });
    return z.object({
        skinColor: hexColorSchema.optional(),
        hairColor: hexColorSchema.optional(),
        eyeColor: hexColorSchema.optional(),
        bodyScale: z.number().min(0).default(1).optional(),
        headScale: z.number().min(0).default(1).optional(),
        eyeSize: z.number().min(0.5).max(2).default(1).optional(),
        eyeType: validEyeType.optional(),
        hairStyle: validHairStyle.optional(),
        shirtColor: hexColorSchema.optional(),
        pantsColor: hexColorSchema.optional(),
        shoeColor: hexColorSchema.optional(),
        hasGlasses: z.boolean().optional()
    }).strict();
}
export default createPlayerAppearanceDefinitionSchema;
//# sourceMappingURL=player-appearance-definition.js.map
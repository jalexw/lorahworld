import type { z as zod } from "zod";
import createCharacterNameSchema from "./character-name-schema";
import createPlayerAppearanceDefinitionSchema from "./player-appearance-definition";

export function createReportPlayerDetailsEventSchema(z: typeof zod) {
  return z.object({
    type: z.literal("playerDetails"),
    uid: z.string().uuid(),
    character_id: z.string().uuid().optional(),
    character_name: createCharacterNameSchema(z).optional(),
    appearance: createPlayerAppearanceDefinitionSchema(z).optional()
  }).required({
    type: true,
    uid: true,
  }).strict();
}

export type ReportPlayerDetailsEvent = zod.infer<
  ReturnType<typeof createReportPlayerDetailsEventSchema>
>;

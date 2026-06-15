import type { z as zod } from "zod";
import createUsernameSchema from "./username-schema";
import createPlayerAppearanceDefinitionSchema from "./player-appearance-definition";

export function createReportPlayerDetailsEventSchema(z: typeof zod) {
  return z.object({
    type: z.literal("playerDetails"),
    uid: z.string().uuid(),
    username: createUsernameSchema(z).optional(),
    appearance: createPlayerAppearanceDefinitionSchema(z).optional()
  }).required({
    type: true,
    uid: true,
  }).strict();
}

export type ReportPlayerDetailsEvent = zod.infer<
  ReturnType<typeof createReportPlayerDetailsEventSchema>
>;

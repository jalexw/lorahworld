import { createPlayerAppearanceDefinitionSchema, createUsernameSchema } from "@/player";
import type { z as zod } from "zod";

export function createAnnouncePlayerJoinedWorldEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerJoinedWorld"),
      uid: z.string().uuid(),
      username: createUsernameSchema(z),
      appearance: createPlayerAppearanceDefinitionSchema(z)
    })
    .required({
      type: true,
      uid: true,
      username: true,
      appearance: true
    })
    .strict();
}

export type AnnouncePlayerJoinedWorldEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerJoinedWorldEventSchema>
>;

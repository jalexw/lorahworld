import { createPlayerAppearanceDefinitionSchema, createUsernameSchema } from "@/player";
import type { z as zod } from "zod";

export function createAnnouncePlayerJoinedServerEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerJoinedServer"),
      uid: z.string().uuid(),
      username: createUsernameSchema(z).optional(),
      appearance: createPlayerAppearanceDefinitionSchema(z).optional(),
    })
    .required({
      type: true,
      uid: true
    })
    .strict();
}

export type AnnouncePlayerJoinedServerEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerJoinedServerEventSchema>
>;

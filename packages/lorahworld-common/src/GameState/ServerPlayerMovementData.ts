import { z } from "zod";
import createUsernameSchema from "@/player/username-schema";

export const serverPlayerMovementDataSchema = z
  .object({
    username: createUsernameSchema(z),
    position: z.tuple([z.number(), z.number(), z.number()]),
    velocity: z.tuple([z.number(), z.number(), z.number()]),
    last_input_sequence: z.number().nonnegative().int().optional(),
  })
  .required({ username: true, position: true, velocity: true })
  .strict();

export type ServerPlayerMovementData = z.infer<
  typeof serverPlayerMovementDataSchema
>;

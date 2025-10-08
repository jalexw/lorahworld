import { z } from "zod";
import usernameSchema from "./username-schema";

export const serverPlayerMovementDataSchema = z
  .object({
    username: usernameSchema,
    position: z.tuple([z.number(), z.number(), z.number()]),
    velocity: z.tuple([z.number(), z.number(), z.number()]),
  })
  .required({ username: true, position: true, velocity: true })
  .strict();

export type ServerPlayerMovementData = z.infer<
  typeof serverPlayerMovementDataSchema
>;

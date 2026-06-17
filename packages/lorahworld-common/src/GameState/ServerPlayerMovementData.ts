import { z } from "zod";

export const serverPlayerMovementDataSchema = z
  .object({
    uid: z.string().uuid(),
    position: z.tuple([z.number(), z.number(), z.number()]),
    velocity: z.tuple([z.number(), z.number(), z.number()]),
    last_input_sequence: z.number().nonnegative().int().optional(),
  })
  .required({ uid: true, position: true, velocity: true })
  .strict();

export type ServerPlayerMovementData = z.infer<
  typeof serverPlayerMovementDataSchema
>;

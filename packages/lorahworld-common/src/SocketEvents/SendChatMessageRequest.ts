import type { z as zod } from "zod";

/** Longest chat message the server will accept (after trimming). */
export const CHAT_MESSAGE_MAX_LENGTH = 256 as const satisfies number;

export function createSendChatMessageRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("sendChatMessage"),
      message: z
        .string()
        .trim()
        .min(1, "Chat messages cannot be empty!")
        .max(
          CHAT_MESSAGE_MAX_LENGTH,
          `Chat messages must be at most ${CHAT_MESSAGE_MAX_LENGTH} characters long!`,
        ),
    })
    .required({
      type: true,
      message: true,
    })
    .strict();
}

export type SendChatMessageRequest = zod.infer<
  ReturnType<typeof createSendChatMessageRequestSchema>
>;

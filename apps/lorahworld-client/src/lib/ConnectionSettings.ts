import { createUsernameSchema } from "@lorahworld/common/player";
import type { ReadonlyURLSearchParams } from "next/navigation";
import { z } from "zod";

export const connectionSettingsFormSchema = z.object({
  game_server_url: z.string().url(),
  username: createUsernameSchema(z)
}).required({
  game_server_url: true,
  username: true
}).strict()

export type ConnectionSettingsFormData = z.infer<typeof connectionSettingsFormSchema>;

export function parseGameConnectionSettings(searchParams: ReadonlyURLSearchParams): ConnectionSettingsFormData {
  if (!searchParams.has("game_server_url")) {
    throw new TypeError("Missing 'game_server_url'!")
  } else if (!searchParams.has("username")) {
    throw new Error("Missing 'username'!")
  }
  const game_server_url = searchParams.get('game_server_url')!
  const username = searchParams.get("username")!;
  const parsed = connectionSettingsFormSchema.safeParse({
    game_server_url,
    username
  });
  if (!parsed.success) {
    throw new TypeError("Failed to parse game connection settings from URL search params!")
  }
  return parsed.data;
}

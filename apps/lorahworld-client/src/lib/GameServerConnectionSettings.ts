import type { ReadonlyURLSearchParams } from "next/navigation";
import { z } from "zod";

export const gameServerConnectionSettingsFormSchema = z.object({
  game_server_url: z.string().url(),
  game_server_password: z.string().optional(),
  uid: z.string().uuid("Player UID must be a valid UUID"),
  // Defaulted so settings persisted before this field existed still parse
  debug: z.boolean().default(false),
  // Whether the connect form should save this server's password to the
  // remembered "URL => password" map (see RememberedGameServerPasswords.ts).
  // Defaulted for the same reason as `debug`.
  remember_password: z.boolean().default(false),
}).required({
  game_server_url: true,
  uid: true,
}).strict();

export type GameServerConnectionSettingsFormData = z.infer<typeof gameServerConnectionSettingsFormSchema>;

export function parseGameServerUrlFromSearchParams(searchParams: ReadonlyURLSearchParams): string {
  if (!searchParams.has("game_server_url")) {
    throw new TypeError("Missing 'game_server_url' in browser search params!")
  }

  const parsed_game_server_url = z.string().url().safeParse(searchParams.get('game_server_url')!)

  if (!parsed_game_server_url.success) {
    throw new TypeError("Failed to parse game server URL from browser search params!", { cause: parsed_game_server_url.error })
  }
  return parsed_game_server_url.data;
}

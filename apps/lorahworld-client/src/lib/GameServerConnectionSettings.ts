import type { ReadonlyURLSearchParams } from "next/navigation";
import { z } from "zod";

export const gameServerConnectionSettingsFormSchema = z.object({
  uid: z.string().uuid(),
  game_server_url: z.string().url(),
  game_server_password: z.string().optional()
}).required({
  uid: true,
  game_server_url: true,
}).strict();

export type ConnectionSettingsFormData = z.infer<typeof gameServerConnectionSettingsFormSchema>;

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

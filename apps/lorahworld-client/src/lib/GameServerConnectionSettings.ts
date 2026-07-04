import type { ReadonlyURLSearchParams } from "next/navigation";
import { createUsernameSchema } from "@lorahworld/common/player";
import { z } from "zod";

export const gameServerConnectionSettingsFormSchema = z.object({
  game_server_url: z.string().url(),
  game_server_password: z.string().optional(),
  // DEV ONLY: self-declared identity for game servers running with
  // DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true. Empty string means "unset"
  // (react-hook-form defaults); it is normalized to undefined before saving.
  dev_uid: z.string().uuid("Player UID must be a valid UUID").or(z.literal("")).optional(),
  dev_username: createUsernameSchema(z).or(z.literal("")).optional(),
}).required({
  game_server_url: true,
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

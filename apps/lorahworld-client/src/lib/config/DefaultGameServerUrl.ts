import "server-only";

import { z } from "zod";
import type { ILogger } from "@lorahworld/common/ILogger";
import assertHttpsInProduction from "@/lib/assertHttpsInProduction";

const urlSchema = z.string().url().refine(assertHttpsInProduction);

/** Loads the default game server url */
export default function DefaultGameServerUrl(logger: ILogger): string {
  const envVar = urlSchema.safeParse(process.env.DEFAULT_GAME_SERVER_URL);
  if (!envVar.success) {
    logger.warn(`Failed to load default game server URL. Error: '${envVar.error.message}'`);
    throw new TypeError("Failed to load default game server URL.", {
      cause: envVar.error
    });
  }
  const gameServerUrl: string = envVar.data;
  return gameServerUrl;
}

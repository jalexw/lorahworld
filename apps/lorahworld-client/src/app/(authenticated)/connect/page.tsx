import "server-only";
import type { ReactElement } from "react";
import ConnectToGameServerView from "./ConnectToGameServerView";
import DefaultGameServerUrl from "@/lib/config/DefaultGameServerUrl";
import isInsecureDevUidAuthAllowed from "@/lib/config/InsecureDevUidAuth";
import assertHttpsInProduction from "@/lib/assertHttpsInProduction";
import renderAtRequestTime from "@/lib/static-export/renderAtRequestTime";

export default async function ConnectToGameServerPage(): Promise<ReactElement> {
  await renderAtRequestTime();

  const default_game_server_url: string = DefaultGameServerUrl({
    log: console.log,
    warn: console.warn,
    error: console.error,
    verbose: console.warn
  });

  if (!assertHttpsInProduction(default_game_server_url)) {
    throw new Error("Default game server URL must use HTTPS in production", {
      cause: default_game_server_url
    });
  }

  const allow_insecure_dev_uid: boolean = isInsecureDevUidAuthAllowed();

  return (
    <ConnectToGameServerView
      default_game_server_url={default_game_server_url}
      allow_insecure_dev_uid={allow_insecure_dev_uid}
    />
  )
}

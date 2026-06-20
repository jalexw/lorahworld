import "server-only";
import type { ReactElement } from "react";
import ConnectToGameServerView from "./ConnectToGameServerView";

export default async function ConnectToGameServerPage(): Promise<ReactElement> {
  return (
    <ConnectToGameServerView />
  )
}

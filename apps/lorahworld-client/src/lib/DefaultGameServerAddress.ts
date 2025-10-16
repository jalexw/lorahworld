"use client";

import isLocalNetworkAddress from "./isLocalNetworkAddress";

const DEFAULT_DEVELOPMENT_GAME_CLIENT_PORT = 4268 as const satisfies number;
const DEFAULT_GAME_SERVER_PORT = 4269 as const satisfies number;

function getDefaultServerAddress(): string {
  let isServer: boolean = false;

  try {
    if (!window) {
      isServer = true;
    }
  } catch (e: unknown) {
    isServer = true;
  }

  let originFromWindow: string | undefined;
  try {
    originFromWindow = window.location.origin;
  } catch (e: unknown) {
    /** no-op */
  }

  if (process.env.NODE_ENV === "production") {
    return "https://lorahworld-gameserver.jalexw.ca";
  }

  if (process.env.NODE_ENV === "development") {
    if (isServer) {
      return `http://localhost:${DEFAULT_GAME_SERVER_PORT}`;
    }

    if (originFromWindow) {
      if (originFromWindow.startsWith("http://")) {
        const withoutProtocol = originFromWindow.slice("http://".length);
        if (
          withoutProtocol ===
          `localhost:${DEFAULT_DEVELOPMENT_GAME_CLIENT_PORT}`
        ) {
          return `http://localhost:${DEFAULT_GAME_SERVER_PORT}`;
        }

        const addressAndPort = withoutProtocol.split(":");
        if (
          addressAndPort.length === 2 &&
          addressAndPort[1] === `${DEFAULT_DEVELOPMENT_GAME_CLIENT_PORT}` &&
          !!addressAndPort[0]
        ) {
          const address = addressAndPort[0];
          if (isLocalNetworkAddress(address)) {
            return `http://${address}:${DEFAULT_GAME_SERVER_PORT}`;
          }
        }
      }
    }

    throw new Error(
      "Failed to determine default game server address for development environment!",
    );
  }

  if (originFromWindow) {
    console.error("Origin for resolve error: ", origin);
  }

  throw new Error("Failed to determine default game server address!");
}

export default getDefaultServerAddress;

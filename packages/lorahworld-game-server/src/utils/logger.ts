// logger.ts
//
// The game server's log. It writes to the console until its host installs
// a logger of its own with `setGameServerLogger` (the dedicated server's
// writes to its log files); every module here logs through these functions,
// so they follow whichever is installed.

import type { ILogger } from "@lorahworld/common/ILogger";

/** Logs to the console, verbose lines left out. */
export const CONSOLE_LOGGER: ILogger = {
  log: (message: string): void => console.log(message),
  warn: (message: string): void => console.warn(message),
  error: (message: string): void => console.error(message),
  verbose: (): void => {},
};

let installed: ILogger = CONSOLE_LOGGER;

/** Send the game server's log lines to `logger` from now on (this thread only). */
export function setGameServerLogger(logger: ILogger): void {
  installed = logger;
}

export function log(message: string): void {
  installed.log(message);
}

export function verbose(message: string): void {
  installed.verbose(message);
}

export function error(message: string): void {
  installed.error(message);
}

export function warn(message: string): void {
  installed.warn(message);
}

/** The installed logger, whichever it is when a line is logged. */
const LOGGER: ILogger = {
  log,
  warn,
  error,
  verbose,
};

export default LOGGER;

import { createLogger, config, format, transports } from "winston";
import ServerConfigLoader, {
  type LorahworldServerConfig,
} from "@/utils/config";
import type { ILogger } from "@lorahworld/common/ILogger";

const { server_name }: LorahworldServerConfig = ServerConfigLoader.load();

const logger = createLogger({
  levels: config.npm.levels,
  level: "info",
  format: format.json(),
  defaultMeta: { server_name: server_name },
  transports: [
    //
    // - Write all logs with importance level of `error` or higher to `error.log`
    //   (i.e., error, fatal, but not other levels)
    //
    new transports.File({ filename: "error.log", level: "error" }),
    //
    // - Write all logs with importance level of `info` or higher to `lorahworld-server.log`
    //   (i.e., fatal, error, warn, and info, but not trace)
    //
    new transports.File({ filename: "lorahworld-server.log" }),
  ],
});

//
// If we're not in production then log to the `console` with the format:
// `${info.level}: ${info.message} JSON.stringify({ ...rest }) `
//
if (process.env.NODE_ENV !== "production") {
  logger.add(
    new transports.Console({
      format: format.simple(),
    }),
  );
}

if (
  typeof process.env.VERBOSE === "string" &&
  process.env.VERBOSE.includes("true")
) {
  logger.add(
    new transports.Console({
      format: format.simple(),
      level: "verbose",
    }),
  );
}

export function log(message: string): void {
  logger.log({
    level: "info",
    message,
  });
  return;
}

export function verbose(message: string): void {
  logger.verbose(message);
}

export function error(message: string): void {
  logger.error(message);
}

export function warn(message: string) {
  logger.warn(message);
}

const LOGGER: ILogger = {
  log,
  warn,
  error,
  verbose,
};

export default LOGGER;

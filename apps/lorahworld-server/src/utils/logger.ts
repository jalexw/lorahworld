import {
  createLogger,
  config,
  format,
  transports,
  type LoggerOptions,
} from "winston";
import ServerConfigLoader, {
  type LorahworldServerConfig,
} from "@/utils/config";
import type { ILogger } from "@lorahworld/common/ILogger";

type LoggerTransports = NonNullable<LoggerOptions["transports"]>;

const { server_name }: LorahworldServerConfig = ServerConfigLoader.load();

const ENABLE_VERBOSE_LOGGING: boolean =
  typeof process.env.VERBOSE === "string" &&
  process.env.VERBOSE.includes("true");

const LOGGER_TRANSPORTS: LoggerTransports = [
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
];

if (process.env.NODE_ENV !== "production") {
  LOGGER_TRANSPORTS.push(
    new transports.Console({
      format: format.simple(),
      level: ENABLE_VERBOSE_LOGGING ? "verbose" : "info",
    }),
  );
}

const logger = createLogger({
  levels: config.npm.levels,
  level: "info",
  format: format.json(),
  defaultMeta: { server_name: server_name },
  transports: LOGGER_TRANSPORTS,
});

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

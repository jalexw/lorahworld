import { createLogger, format, transports } from "winston";

const logger = createLogger({

  level: 'info',
  format: format.json(),
  defaultMeta: { service: 'lorahworld-server' },
  transports: [
    //
    // - Write all logs with importance level of `error` or higher to `error.log`
    //   (i.e., error, fatal, but not other levels)
    //
    new transports.File({ filename: 'error.log', level: 'error' }),
    //
    // - Write all logs with importance level of `info` or higher to `lorahworld-server.log`
    //   (i.e., fatal, error, warn, and info, but not trace)
    //
    new transports.File({ filename: 'lorahworld-server.log' }),
  ],
});

//
// If we're not in production then log to the `console` with the format:
// `${info.level}: ${info.message} JSON.stringify({ ...rest }) `
//
if (process.env.NODE_ENV !== 'production') {
  logger.add(new transports.Console({
    format: format.simple(),
  }));
}

export default logger;

export function log(message: string): void {
  logger.log({
    level: "INFO",
    message
  })
}

export function verbose(message: string): void {
  logger.verbose(message);
}

export function error(message: string): void {
  logger.error(message)
}

export function warn(message: string) {
  logger.warn(message)
}

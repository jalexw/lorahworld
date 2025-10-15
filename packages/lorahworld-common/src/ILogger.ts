// ILogger.ts

export interface ILogger {
  warn(message: string): void;
  verbose(message: string): void;
  log(message: string): void;
  error(message: string): void;
}

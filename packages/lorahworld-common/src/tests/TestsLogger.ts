import type { ILogger } from "@/ILogger";

const TestsLogger = {
  log: console.log,
  verbose: console.log,
  error: console.error,
  warn: console.warn,
} as const satisfies ILogger;

export default TestsLogger;

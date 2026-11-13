// test-config.ts
//
// The server config the test suites and benchmarks run with: every setting
// at its default, in the `test` environment. (Named after the dedicated
// server's env-reading loader, whose place it takes here.)

import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import createDefaultGameServerConfig from "@/config/default-game-server-config";

let config: LorahworldServerConfig | null = null;

export const ServerConfigLoader = {
  load(): LorahworldServerConfig {
    config ??= createDefaultGameServerConfig({ environment: "test" });
    return config;
  },
};

export default ServerConfigLoader;

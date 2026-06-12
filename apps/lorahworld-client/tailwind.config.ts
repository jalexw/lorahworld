console.log("@lorahworld/client - tailwind.config.ts");

import type { Config } from "tailwindcss";
// Import the config factory
import { SchemaVaultsTailwindConfigFactory } from "@schemavaults/theme";

let config: Config;
try {
  // Initialize the config factory
  const configFactory = new SchemaVaultsTailwindConfigFactory();

  // Generate and export the config
  config = configFactory.createConfig({
    content: [
      "./src/**/*.{tsx,jsx,js,ts}",
      "@schemavaults/ui"
    ],
  }) satisfies Config;
} catch (e) {
  throw new Error(
    "Failed to generate TailwindCSS config using @schemavaults/theme module!",
    { cause: e }
  );
}

export default config;

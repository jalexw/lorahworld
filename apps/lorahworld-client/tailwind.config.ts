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

// Lorahworld's own additions on top of the shared theme:
//   - `font-display`: the self-hosted Cinzel titles (src/app/fonts/display-font.ts)
//   - `animate-sky-glow` / `animate-twinkle`: the opacity loops of the title
//     screen's sky backdrop (src/components/sky-backdrop/)
config.theme = {
  ...config.theme,
  extend: {
    ...config.theme?.extend,
    fontFamily: {
      // The variable already names next/font's size-adjusted fallback stack.
      display: ["var(--font-display)", "serif"],
    },
    keyframes: {
      "sky-glow": {
        "0%, 100%": { opacity: "0.3" },
        "50%": { opacity: "0.9" },
      },
      twinkle: {
        "0%, 100%": { opacity: "1" },
        "50%": { opacity: "0.2" },
      },
    },
    animation: {
      "sky-glow": "sky-glow 16s ease-in-out infinite",
      twinkle: "twinkle 5s ease-in-out infinite",
    },
  },
};

export default config;

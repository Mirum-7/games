import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

export default defineConfig([
  globalIgnores(["**/.*/**", "**/dist/**", "**/generated/**", "**/next-env.d.ts"]),
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    extends: [next],
    settings: { next: { rootDir: "apps/web" } },
  },
  {
    files: ["{apps,games,packages,scripts}/**/*.{ts,tsx,mts,cts}"],
    extends: [typescript],
  },
]);

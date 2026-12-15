import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  root: "dev",
  publicDir: fileURLToPath(new URL("../data", import.meta.url)),
});

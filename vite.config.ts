/// <reference types="vitest" />
import { defineConfig } from "vite";

export default defineConfig({
  base: "/spelling-bee/",
  test: { environment: "node" },
});

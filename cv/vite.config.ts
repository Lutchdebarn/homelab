import { resolve } from "node:path";
import { defineConfig } from "vite";

// Two pages: French at /, English at /eng/
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        fr: resolve(import.meta.dirname, "index.html"),
        en: resolve(import.meta.dirname, "eng/index.html"),
      },
    },
  },
});

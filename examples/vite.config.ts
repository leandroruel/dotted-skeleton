import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const root = decodeURIComponent(new URL(".", import.meta.url).pathname);
const library = decodeURIComponent(
  new URL("../src/index.ts", import.meta.url).pathname,
);
const libraryCss = decodeURIComponent(
  new URL("../src/styles/blueprint.css", import.meta.url).pathname,
);

export default defineConfig({
  root,
  plugins: [react()],
  resolve: {
    alias: {
      "blueprint-skeleton/styles.css": libraryCss,
      "blueprint-skeleton": library,
    },
  },
  build: {
    outDir: decodeURIComponent(new URL("../dist-examples", import.meta.url).pathname),
    emptyOutDir: true,
  },
});

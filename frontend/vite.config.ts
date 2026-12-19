import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { mkdirSync, copyFileSync } from "node:fs";
import { resolve } from "node:path";
// Use installed OCR assets in development and in the production build.
const assets = [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
];
const dir = resolve("public/ocr");
mkdirSync(dir, { recursive: true });
for (const f of assets)
  copyFileSync(resolve("node_modules", f), resolve(dir, f.split("/").at(-1)!));
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
});

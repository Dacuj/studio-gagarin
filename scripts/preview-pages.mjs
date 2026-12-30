import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { preview } from "vite";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { basePath } = JSON.parse(await readFile(join(root, "dist/pages-build.json"), "utf8"));
// Serve the static export with byte-range support for streaming MP4s.
const server = await preview({
  root,
  configFile: false,
  appType: "mpa",
  base: `${basePath}/`,
  build: { outDir: "dist/client" },
  preview: { host: "127.0.0.1", port: 4191, strictPort: true },
});
server.printUrls();

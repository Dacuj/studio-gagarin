import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { strict as assert } from "node:assert";

const root = "dist/client";
const {basePath} = JSON.parse(await readFile("dist/pages-build.json", "utf8"));
const paths = ["", "directory/", "home-video/", "index/", "credits/", "articles/", "manifesto/", "salvati/",
  "interviste/corpo/", "interviste/citta/", "interviste/macchina/", "shop/", "shop/help-a-junkie/",
  "shop/kind-hearted-degenerate/", "shop/i-love-books/", "shop/i-feel-fine/"];
const seen = new Set();
async function check(url) {
  if (seen.has(url) || !url.startsWith("/")) return;
  seen.add(url);
  assert(url.startsWith(basePath + "/"), "Path outside Pages root " + url);
  const local = url.slice(basePath.length).split(/[?#]/)[0];
  const file = join(root, local, local.endsWith("/") ? "index.html" : "");
  const info = await stat(file);
  assert(info.size > 0 && info.isFile(), "Missing file " + file);
}
for (const path of paths) {
  const html = await readFile(join(root, path, "index.html"), "utf8");
  assert(html.includes('viewport-fit=cover'), "Missing mobile viewport at " + path);
  for (const [,url] of html.matchAll(/(?:href|src|srcSet|poster)="([^"]+)"/g)) await check(url);
}
const css = join(root, "_next/static/css");
for (const file of await readdir(css)) {
  const styles = await readFile(join(css,file), "utf8");
  for (const [,url] of styles.matchAll(/url\(["']?(\/[^)'"]+)/g)) await check(url);
}
for (const ext of ["-silent.mp4", "-mobile-light-silent.mp4"]) await check(basePath + "/media/prologue/studio-gagarin-18" + ext);
await stat(join(root,".nojekyll"));
console.log("Verified", paths.length, "pages and", seen.size, "URLs under", basePath || "/");

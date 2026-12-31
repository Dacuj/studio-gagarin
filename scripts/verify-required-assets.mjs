import { readFile, stat } from "node:fs/promises";
for (const name of ["eye", "rabbit", "grin", "mouth", "eyes", "blast", "pacifier", "bomb"]) {
  const file = await stat("public/media/chat/" + name + ".svg");
  if (!file.isFile() || !file.size) throw new Error("Missing chat emote " + name);
}
for (const name of ["xerox-turns.webp", "xerox-solo.png", "xerox-maschera-frontale.webp", "xerox-maschera.webp"]) {
  const file = await stat("public/media/" + name);
  if (!file.isFile() || !file.size) throw new Error("Missing portrait " + name);
}
for (const folder of ["", "mini/"]) {
  for (const id of ["00", "01", "02", "03", "04", "05"]) {
    const file = await stat(`public/media/players/${folder}${id}.png`);
    if (!file.isFile() || !file.size) throw new Error("Missing pixel portrait " + id);
  }
}
for (const suffix of ["-silent.mp4", ".jpg", "-mobile-light-silent.mp4", "-mobile.webp", "-mobile.jpg", "-en.vtt"]) {
  const name = "studio-gagarin-18" + suffix;
  const file = await stat("public/media/prologue/" + name);
  if (!file.isFile() || !file.size) throw new Error("Missing film material " + name);
}
const prologue = await readFile("app/home-video/prologue-video.tsx", "utf8");
const replies = [...prologue.matchAll(/\{ name: "([\w-]+)", label:/g)];
if (!replies.length) throw new Error("Missing tap replies");
for (const [, name] of replies) {
  for (const suffix of [".gif", "-still.gif"]) {
    const file = await stat("public/media/prologue/reactions/" + name + suffix);
    if (!file.isFile() || !file.size) throw new Error("Missing tap reaction " + name + suffix);
  }
}
for (const guest of ["siro", "leda", "nino"]) {
  const cover = await stat(`public/media/conversations/${guest}-print.webp`);
  if (!cover.isFile() || !cover.size) throw new Error("Missing print for " + guest);
  for (const name of guest === "nino" ? ["print",2,3,4,5] : [2,3,4,5]) {
    const file = await stat(`public/media/conversations/screen/${guest}-${name}.webp`);
    if (!file.isFile() || !file.size) throw new Error("Missing monitor image for " + guest);
  }
  for (let frame = 1; frame <= 5; frame++) {
    const path = `public/media/conversations/${guest}-${frame}.webp`;
    const file = await stat(path);
    if (!file.isFile() || !file.size) throw new Error("Missing photograph " + path);
  }
}
for (const id of ["01", "02", "03", "04"]) {
  for (const gallery of ["casting", "indossate"]) {
    const file = await stat(`public/media/shop/${gallery}/${id}.webp`);
    if (!file.isFile() || !file.size) throw new Error("Missing shop image " + gallery + "/" + id);
  }
}
for (let second = 0; second < 10; second++) {
  const file = await stat(`public/media/prologue/frames/18-${second}.webp`);
  if (!file.isFile() || !file.size) throw new Error("Missing fallback frames at second " + second);
}
for (const name of ["09-spleen-aholic-acid-preview.png", "spleen-poster-sd15-v3-subtitle.jpg", "algorithmic-resistance-v11-abstract-1920.png"]) {
  const file = await stat("public/media/maxxing/" + name);
  if (!file.isFile() || !file.size) throw new Error("Missing I Love Maxxing artwork " + name);
}

// The randomized collage uses names from its image pools rather than HTML links.
const collage = await readFile("app/directory/ritagli.tsx", "utf8");
const cutouts = [...collage.matchAll(/"([\w-]+\.(?:png|gif|jpg))"/g)];
if (!cutouts.length) throw new Error("Missing collage image pools");
for (const [, name] of cutouts) {
  const file = await stat("public/media/ritagli/" + name);
  if (!file.isFile() || !file.size) throw new Error("Missing collage image " + name);
}

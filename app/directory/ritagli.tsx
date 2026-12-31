import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Interview } from "./contents";
import s from "./ritagli.module.css";

// The collage assets are independent of the original interview covers.
const base = "/media/ritagli/";
const scenery = [
  "breakup.jpg", "terminal.jpg", "keys.jpg", "madonna.jpg", "selfie.jpg",
];
const windows = [
  "win-0.jpg", "win-1.jpg", "win-11.jpg", "win-12.jpg", "win-15.jpg", "win-17.jpg",
  "win-18.jpg", "win-19.png", "win-21.jpg", "win-22.jpg", "win-7.jpg",
];
const ads = [
  "aliens.gif", "emails.gif", "emoticons.gif", "eq.gif", "furby.jpg", "mic.gif",
  "80s.gif", "panasonic.gif", "geocities.gif",
];
const phrases = [
  "weird.jpg", "spleen.png", "stash0.gif", "stash1.gif", "stash5.gif", "wow1.gif",
  "wow3.gif", "free1.gif", "hot3.gif", "welcome0.gif", "eyes3.gif", "welcome2.gif",
  "badge8.gif", "badge3.gif", "badge4.gif", "badge0.gif", "badge2.gif", "hot0.gif",
];
const toys = [
  "pile0.gif", "pile1.gif", "pile6.gif", "pile5.gif", "email3.gif", "pile7.gif",
];
const stamps = [
  "virus.gif", "help1.gif", "i1.gif", "wow2.gif", "hot2.gif", "pile10.gif",
  "pile8.gif", "pile9.gif", "stash2.gif", "stash3.gif", "stash4.gif", "stash6.gif",
  "stash10.gif", "eyes0.gif", "eyes1.gif", "eyes2.gif", "eyes4.gif", "money1.gif",
  "money2.gif", "casino0.gif", "casino2.gif", "shop3.gif", "shop2.gif", "help2.gif",
  "free0.gif",
];
const invites = [
  "enter0.gif", "enter3.gif", "click0.gif", "click11.gif", "click12.gif", "click1.gif",
  "enter4.gif", "click7.gif",
];

const range = (low: number, high: number) => low + Math.random() * (high - low);
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];
function draw(files: string[], previous: Set<string>) {
  const available = files.filter(name => !previous.has(name));
  return () => available.splice(Math.floor(Math.random() * available.length), 1)[0];
}

// Offsets are percentages of the print. Each cover has different lettering.
// Keep the middle of the two edges free for the speakers.
type Guest = Interview["guest"];
const corners: Record<Guest, number[][]> = {
  siro: [[6, 18], [89, 8], [8, 73], [93, 73]],
  leda: [[17, 1], [92, 12], [7, 68], [94, 89]],
  nino: [[16, 5], [90, 12], [9, 85], [91, 72]],
};

type Stamp = {corner: number; file: string; style: CSSProperties};

export function useEntry(guest: Guest | undefined) {
  const recent = useRef<Stamp[]>([]);
  const [stamp, setStamp] = useState<Stamp>();
  useLayoutEffect(() => {
    if (!guest) return;
    // Keep the last two placements out of the draw, even when swiping back.
    const history = recent.current;
    const options = corners[guest];
    const corner = pick(options.map((_, i) => i).filter(i => !history.some(item => item.corner === i)));
    const [x, y] = options[corner];
    const file = pick(invites.filter(name => !history.some(item => item.file === name)));
    const style = {
      left: range(x - 3, x + 3) + "%", top: range(y - 2, y + 2) + "%",
      rotate: range(-8, 8) + "deg",
    };
    const next = {corner, file, style};
    recent.current = [next, ...history.slice(0, 1)];
    setStamp(next);
  }, [guest]);

  return guest && stamp ? <img data-entry="" alt="" draggable={false} src={base + stamp.file}
    className={s.enter} style={stamp.style} /> : null;
}

type Piece = {file: string; kind: string; style: CSSProperties};

function scatter(post: number, previous = new Set<string>()) {
  // Don't show the same window, slogan or backdrop on consecutive slides.
  const background = draw(scenery, previous)();
  const used = new Set([background]);
  const pieces: Piece[] = [];
  const dialog = draw(windows, previous), ad = draw(ads, previous);
  const sticker = draw(stamps, previous), title = draw(phrases, previous);
  const add = (file: string, kind: string, x: number, y: number, size: number, angle = 0) => {
    used.add(file);
    pieces.push({file, kind, style: {
      "--x": x, "--y": y, "--size": size, rotate: angle + "deg",
      animationDelay: Math.floor(range(0, 115)) + "ms",
    } as CSSProperties});
  };

  // In landscape the piles spill in from opposite sides, in portrait
  // from above and below. Let one pile build up more than the other.
  const reverse = Math.random() < .5;
  const density = Math.floor(range(2, 5));
  const split = Math.random() < .55;
  for (const big of [true, false]) {
    const side = big === reverse ? s.near : s.far;
    const x = range(.26, .88), y = range(.18, .72);
    const count = big ? density : 5 - density;
    const slope = Math.random() < .5 ? 1 : -1;
    add(ad(), side, range(.26, .85), range(.1, .84), range(.7, 1.16), range(-4, 4));
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2);
      const step = split ? range(.14, .26) : range(.035, .12);
      add(dialog(), side, x + slope * offset * step, y + offset * step,
        range(.47, .92), range(-1.5, 1.5));
    }
    if (Math.random() < .7) add(ad(), side, range(.25, .97), y + range(-.35, .29), range(.55, 1.05));
    add(sticker(), side, range(.36, 1.16), y + range(-.19, .23), range(.18, .46), range(-12, 12));
    add(sticker(), side, range(.13, .92), range(.08, .85), range(.13, .37));
  }

  // Tuck a stray badge under the edge of the print.
  add(sticker(), s.edge, Math.random() < .5 ? -1 : 1, range(.15, .81), range(.18, .34), range(-14, 14));
  if (split) add(title(), s.edge, Math.random() < .5 ? -1 : 1, range(.1, .36), range(.3, .56), range(-12, 12));

  // Overscan the lettering across the lower edge, like a pile of broken
  // web banners. Its original proportions are always preserved.
  const n = Math.round(range(3, 5));
  for (let i = 0; i < n; i++) {
    add(title(), s.words, (i + range(.22, .78)) / n, range(.45, .88), range(1.12, 1.84) / n, range(-6, 6));
  }
  add(draw(toys, previous)(), s.toys, range(.18, .88), range(.18, .88), range(.34, .68));
  add(sticker(), s.stray, range(.08, .95), range(.32, .92), range(.06, .16));
  return {post, background, pieces, used};
}

export function Montage({post}: {post: number}) {
  const [scene, setScene] = useState(() => scatter(post));
  if (scene.post !== post) setScene(scatter(post, scene.used));
  return <>
    <div className={s.wall} aria-hidden="true">
      <img src={base + scene.background} alt="" draggable={false} />
    </div>
    <div className={s.pieces} key={post} aria-hidden="true" data-cutouts="">
      {scene.pieces.map(({file, kind, style}) =>
        <img key={file} alt="" src={base + file} draggable={false} className={kind} style={style} />
      )}
    </div>
  </>;
}

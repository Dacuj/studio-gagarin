import { useLayoutEffect, useRef } from "react";
import s from "./editions.module.css";

const icons = ["grin", "eye", "rabbit"];
const inks = ["#ff60d2", "#e7fa25", "#35ffc1", "#9c97ff"];
const rand = (n: number) => Math.floor(Math.random() * n);

// Colour and pictures travel with the letters, even across a line break.
function makeStrip() {
  const strip = document.createElement("span");
  let nextIcon = 6 + rand(8);
  let nextInk = 1 + rand(8);
  let icon = rand(icons.length);
  let ink = rand(inks.length);
  for (let i = 0; i < 180; i++) {
    if (i === nextIcon) {
      const emote = document.createElement("img");
      emote.src = "/media/chat/" + icons[icon] + ".svg";
      emote.alt = "";
      emote.draggable = false;
      strip.append(emote);
      icon = (icon + 1 + rand(icons.length - 1)) % icons.length;
      nextIcon += 15 + rand(14);
    } else {
      for (const [j, letter] of ["g", "a"].entries()) {
        if (2 * i + j < nextInk) {
          strip.append(letter);
          continue;
        }
        const accent = document.createElement("span");
        accent.style.color = inks[ink];
        accent.textContent = letter;
        strip.append(accent);
        ink = (ink + 1 + rand(inks.length - 1)) % inks.length;
        nextInk = 2 * i + j + 8 + rand(12);
      }
    }
  }
  strip.normalize();
  return strip;
}

export function Wordmark() {
  const block = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => {
    const mark = block.current;
    if (!mark) return;
    const rows = [...mark.querySelectorAll<HTMLElement>("[data-line]")];
    const strip = makeStrip();
    const tracks = rows.map(row => {
      const track = row.firstElementChild as HTMLElement;
      track.replaceChildren(strip.cloneNode(true), strip.cloneNode(true));
      return track;
    });
    const first = tracks[0].firstElementChild!;
    // Three windows on one long line. The first pixel of each row must be
    // the very next pixel after the end of the preceding row.
    const size = () => {
      const period = first.getBoundingClientRect().width;
      if (!period) return;
      const widths = rows.map(row => row.getBoundingClientRect().width);
      mark.style.setProperty("--period", period + "px");
      let offset = 0;
      tracks.forEach((track, i) => {
        track.style.marginLeft = -offset + "px";
        const copies = 1 + Math.ceil((offset + widths[i]) / period);
        while (track.childElementCount < copies) track.append(strip.cloneNode(true));
        offset = (offset + widths[i]) % period;
      });
    };
    const observer = new ResizeObserver(size);
    for (const row of rows) observer.observe(row);
    observer.observe(first);
    size();
    return () => observer.disconnect();
  }, []);

  return <a ref={block} className={s.mark} href="/directory/" aria-label="studio gagagagaga · indice">
    {[0, 1, 2].map(n => <span className={s.line} key={n} aria-hidden="true">
      {n === 0 && <span className={s.prefix}>studio:{" "}</span>}
      <span data-line=""><span className={s.track}>{"ga".repeat(140)}</span></span>
    </span>)}
  </a>;
}

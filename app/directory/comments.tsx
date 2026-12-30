import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Interview } from "./contents";
import { Speaker } from "./players";
import s from "./comments.module.css";

type Utterance = {name: string; text: string};

// Short cuts directly from the transcript. Each entry picks a line and
// optionally a sentence from it. Keep the occasional longer reply intact.
const cuts: Record<Interview["guest"], [line: number, part?: number][]> = {
  siro: [
    [2], [3, 0], [3, 1], [4], [5], [6], [7, 0], [7, 1], [8],
    [9, 0], [10], [11, 0], [11, 1], [11, 2], [12], [13, 0], [14], [15],
    [16], [17, 0], [18], [19],
  ],
  leda: [
    [12], [13, 0], [13, 1], [2], [3, 0], [3, 1], [4], [5], [6],
    [7, 0], [7, 1], [8], [9, 0], [10], [11, 0], [11, 1], [11, 3], [18],
    [19, 0], [19, 1],
  ],
  nino: [
    [18], [19, 0], [19, 1], [2], [3, 0], [3, 1], [4], [5], [6],
    [7, 0], [8], [9, 0], [10], [11, 0], [12], [13, 0], [13, 1], [14],
    [15, 0], [16], [17, 0], [17, 2], [20], [21, 0], [21, 1],
  ],
};

function phrases(story: Interview) {
  return cuts[story.guest].map(([index, part]) => {
    const [name, line] = story.lines[index];
    const text = part === undefined ? line : line.match(/\S[\s\S]*?(?:[.?!](?=\s)|$)/g)?.[part] ?? line;
    return {name, text};
  });
}

export function useChat(story: Interview, active: boolean) {
  const [lines] = useState(() => phrases(story));
  const [cursor, setCursor] = useState(2);
  useEffect(() => {
    if (!active) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number;
    const queue = () => {
      clearTimeout(timer);
      if (document.hidden || reduce.matches) return;
      const duration = Math.min(1650, 440 + 14 * lines[cursor % lines.length].text.length);
      timer = window.setTimeout(() => setCursor(c => c+1), duration);
    };
    queue();
    document.addEventListener("visibilitychange", queue);
    reduce.addEventListener("change", queue);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", queue);
      reduce.removeEventListener("change", queue);
    };
  }, [active, cursor, lines]);

  const recent = Array.from({length: Math.min(8, cursor+1)}, (_, i) => {
    const n = Math.max(0, cursor-7) + i;
    return lines[n % lines.length];
  });
  return {recent, cursor};
}

export function ReelChat({story, recent, cursor}: {
  story: Interview; recent: Utterance[]; cursor: number
}) {
  const stack = useRef<HTMLDivElement>(null);
  const last = useRef(cursor);
  useLayoutEffect(() => {
    if (!stack.current) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const [i,row] of [...stack.current.children].entries()) {
      row.animate([
        {opacity:0,transform:"translate(-.65em, 1.5em)"},
        {opacity:1,transform:"translate(0, 0)"},
      ], {duration:130,delay:i*48,fill:"backwards",easing:"cubic-bezier(.15,.64,.19,1)"});
    }
  }, []);
  useLayoutEffect(() => {
    const list = stack.current;
    const incoming = list?.lastElementChild as HTMLElement | null;
    if (!incoming || !list || last.current === cursor) return;
    last.current = cursor;
    // The incoming row can run over several lines. Move the old rows by its
    // real height so their baselines stay put as the oldest row disappears.
    const options = {duration: 125, easing: "cubic-bezier(.18,.7,.21,1)"};
    const spill = list.offsetHeight - (list.parentElement?.clientHeight ?? 0);
    const rise = Math.min(incoming.offsetHeight, spill);
    if (rise > 0) list.animate([{transform: `translateY(${rise}px)`}, {transform: "translateY(0)"}], options);
    incoming.animate([{opacity: 0, transform: "translateX(-.6em)"}, {opacity: 1, transform: "none"}], options);
  }, [cursor]);

  return <div className={s.live} data-reel-chat={story.guest} aria-hidden="true">
    <div className={s.stack} ref={stack}>
      {recent.map(({name, text}, i) =>
        <p key={cursor-recent.length+1+i} data-speaker={name}>
          <Speaker name={name} /> {text}
        </p>
      )}
    </div>
  </div>;
}

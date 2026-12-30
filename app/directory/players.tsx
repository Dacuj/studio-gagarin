import { memo, useEffect, useRef } from "react";
import type { Interview } from "./contents";
import s from "./players.module.css";

// Slots are independent of the display names. Slot 00 is always the host.
const guests = new Map([["siro", 1], ["leda", 2], ["nino", 3]]);
function face(name: string) {
  const id = name === "gagarin" ? 0 : guests.get(name) ??
    (1 + [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 5, 0));
  return String(id).padStart(2, "0") + ".png";
}

export function Speaker({name}: {name: string}) {
  return <b className={s.speaker}>
    <img width={20} height={20} alt="" src={"/media/players/mini/" + face(name) + "?gb32"} />
    {name}:
  </b>;
}

// Five columns of seven pixels per letter. Unlisted glyphs use live text.
const alphabet: Record<string, number[]> = {
  " ":[0,0,0,0,0],
  A:[126,9,9,9,126], B:[127,73,73,73,54], C:[62,65,65,65,34], D:[127,65,65,65,62],
  E:[127,73,73,73,65], F:[127,9,9,9,1], G:[62,65,73,73,122], H:[127,8,8,8,127],
  I:[65,65,127,65,65], J:[32,64,65,63,1], K:[127,8,20,34,65], L:[127,64,64,64,64],
  M:[127,2,12,2,127], N:[127,2,12,16,127], O:[62,65,65,65,62], P:[127,9,9,9,6],
  Q:[62,65,81,33,94], R:[127,9,25,41,70], S:[38,73,73,73,50], T:[1,1,127,1,1],
  U:[63,64,64,64,63], V:[31,32,64,32,31], W:[127,32,24,32,127], X:[99,20,8,20,99],
  Y:[3,4,120,4,3], Z:[97,81,73,69,67],
};

export function Label({name, className = s.label}: {name: string; className?: string}) {
  const letters = [...name.toUpperCase()];
  if ((className === s.label && letters.length > 8) || letters.some(c => !alphabet[c])) return <span className={s.long}>{name}</span>;
  const w = letters.length * 6 - 1;
  let d = "";
  letters.forEach((c, i) => alphabet[c].forEach((bits, x) => {
    for (let y=0; y<7; y++) if ((bits >> y) & 1) d += `M${6*i+x} ${y}h1v1h-1z`;
  }));
  return <svg className={className} viewBox={`0 0 ${w} 7`} width={w*2} height={14}
    fill="currentColor" shapeRendering="crispEdges" preserveAspectRatio="none">
    <title>{name}</title><path d={d} />
  </svg>;
}

// Each side has its own sequence of bursts. Never split a joined emoji.
function stream(...groups: string[]) {
  const repeats = [3, 2, 5, 1, 4, 2, 3, 5, 1, 2, 3, 4, 2, 1, 4, 2];
  return groups.map((group, i) => group.repeat(repeats[i % repeats.length])).join("");
}

const reactions: Record<Interview["guest"], {host: string; guest: string}> = {
  siro: {
    host: stream("👁️👄👁️","🐇","🦷","🙉","🤡","🫦","👶🏻","💋","👽","🧠⚡","👅","👹","🍼","👂👃👂","🦷","💀"),
    guest: stream("🤧","💊💊","😂","🫵","👄","🦠","🤑","🦷","👁️","🤧🤧","😈","👅","🐰","🫠","💋","🩸💋"),
  },
  leda: {
    host: stream("🐰","🎟️","👀","🍿","💎","👶🏼💸","🏃","🛒","🪞","👁️👄👁️","🍒","🤡","🖕","😵‍💫","💸","🐇🐇"),
    guest: stream("🛒💨","👻","🤑","💫","💊","🍿👶🏻","👠","💸","🎰","👄","🥶","🧊","👼","🐇","🫦","💎🤏"),
  },
  nino: {
    host: stream("👂👁️👂","📼","👽","💾","🦷","👄","💀","🚨","🦠","🪰👂","🧠","⚡","🔊","🐇","👁️","🤡🤡"),
    guest: stream("👻","🤫","👂","🧠","💊","🪥🦷","😵‍💫","👀","👶🏻","🫀","🪰","📢","🩸","🍼","👹","🙉💥"),
  },
};

const Emotes = memo(function Emotes({sequence, talking}: {sequence: string; talking: boolean}) {
  const tape = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    // Change speed in place so replies never reset either loop.
    for (const motion of tape.current?.getAnimations() ?? []) {
      motion.updatePlaybackRate(talking ? 1.65 : .75);
    }
  }, [talking]);
  return <div className={s.voice}>
    <div className={s.slot}>
      <span className={s.tape} ref={tape}><span>{sequence}</span><span>{sequence}</span></span>
    </div>
  </div>;
});

export function Players({story, recent}: {
  story: Interview;
  recent: ReadonlyArray<{name: string}>;
}) {
  const talking = recent.at(-1)?.name;
  const exchange = reactions[story.guest];
  return <div className={s.players} data-players={story.guest} aria-hidden="true">
    {["gagarin", ...story.speakers].map(name =>
      <div className={s.player} key={name} data-player={name} data-talking={name === talking || undefined}>
        <img src={"/media/players/" + face(name) + "?gb32"} alt="" width={32} height={32} draggable={false} />
        <Label name={name} />
        <Emotes sequence={name === "gagarin" ? exchange.host : exchange.guest} talking={name === talking} />
      </div>
    )}
  </div>;
}

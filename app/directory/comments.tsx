import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Interview } from "./contents";
import { Speaker } from "./players";
import s from "./comments.module.css";

type Utterance = {name: string; text: string; ja: string};

// Short cuts directly from the transcript. Each entry picks a line and
// optionally a sentence from it. Keep the occasional longer reply intact.
// Keep the short Japanese subtitle with its cut so both sides share one clock.
const cuts: Record<Interview["guest"], [line: number, ja: string, part?: number][]> = {
  siro: [
    [2, "その笑い方、誰似？"],
    [3, "母さんだよ。", 0],
    [3, "最後に二回、咳するの。", 1],
    [4, "君も？"],
    [5, "うん。タバコも吸わないのに"],
    [6, "いつ気づいた？"],
    [7, "練習後、マイク切り忘れて。", 0],
    [7, "迎えに来たのかと思った。", 1],
    [8, "何が面白かったの？"],
    [9, "冷蔵庫も切ったのにピーって", 0],
    [10, "テープに入ってる？"],
    [11, "待って、ヘッドホンして。", 0],
    [11, "ここで片方の鼻を塞ぐ。", 1],
    [11, "音、変わったでしょ？", 2],
    [12, "これがお母さん？"],
    [13, "いや、俺。", 0],
    [14, "お母さんは何て？"],
    [15, "バカにするなってキレる。"],
    [16, "ちょっとはしてるでしょ？"],
    [17, "まあ、ちょっとね。", 0],
    [18, "結局ベースは録れた？"],
    [19, "うん。でも人気はこっち。"],
  ],
  leda: [
    [12, "どこに座ってた？"],
    [13, "Ｇ列の９番。", 0],
    [13, "今は冷凍グリーンピース。", 1],
    [2, "映画館の跡地、今は？"],
    [3, "激安スーパー。", 0],
    [3, "床の傾斜はそのまま。", 1],
    [4, "どれくらい？"],
    [5, "カートが勝手にスクリーンへ"],
    [6, "まだスクリーンあるの？"],
    [7, "ないよ。そう呼んでるだけ。", 0],
    [7, "レジでもつい小声になる。", 1],
    [8, "チケット、いくらだった？"],
    [9, "最後の１５分はタダで入れた", 0],
    [10, "じゃあ結末しか知らないの？"],
    [11, "うん、そういう映画だらけ。", 0],
    [11, "雪の上をパンツ一丁で走る男", 1],
    [11, "誰から逃げてたのかは謎。", 3],
    [18, "また行った？"],
    [19, "うん、次の日に。", 0],
    [19, "見つけたって伝えたくて。", 1],
  ],
  nino: [
    [18, "いっぱいいっぱいになる？"],
    [19, "全部一度に聴こうとするとね", 0],
    [19, "だから一つの音だけ追う。", 1],
    [2, "放置してたファイル名は？"],
    [3, "silenzio.wav", 0],
    [3, "１．５ギガ。", 1],
    [4, "何の音？"],
    [5, "俺のいない自室、２時間分。"],
    [6, "なんで２時間？"],
    [7, "中古の録音機を買ってさ。", 0],
    [8, "君はどこにいたの？"],
    [9, "下の通り。", 0],
    [10, "２時間ずっと上を見てたの？"],
    [11, "いや、向かいで髪切ってた。", 0],
    [12, "聴いたことある？"],
    [13, "８分まで。", 0],
    [13, "そこで誰かが咳払いする。", 1],
    [14, "一人暮らしだった？"],
    [15, "うん。隣の歯磨きは聞こえた", 0],
    [16, "隣の人かな？"],
    [17, "かもね。", 0],
    [17, "ヘッドホン、外しちゃった。", 2],
    [20, "開いてみる？"],
    [21, "うん。", 0],
    [21, "スピーカーでね。隣に来て。", 1],
  ],
};

function phrases(story: Interview) {
  return cuts[story.guest].map(([index, ja, part]) => {
    const [name, line] = story.lines[index];
    const text = part === undefined ? line : line.match(/\S[\s\S]*?(?:[.?!](?=\s)|$)/g)?.[part] ?? line;
    return {name, text, ja};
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

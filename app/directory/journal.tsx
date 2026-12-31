import type { CSSProperties, ReactNode, Ref } from "react";
import { articlePath, interviews, type Interview } from "./contents";
import { Players, Speaker } from "./players";
import { ReelChat, useChat } from "./comments";
import { Montage } from "./ritagli";
import s from "./journal.module.css";

function Line({ story, index }: { story: Interview; index: number }) {
  const [name, it, en] = story.lines[index];
  return <div className={s.line} data-speaker={name} data-other={name === story.speakers[1] || undefined}>
    <p lang="it"><Speaker name={name} /> {it}</p>
    <p lang="en">{en}</p>
  </div>;
}

function Lettering({ story }: { story: Interview }) {
  const { guest, topic } = story;
  return <>
    <span className={s.intro}>conversation with</span>{" "}
    <span className={s.name}>
      {guest === "nino" ? <>
        <span>{guest}<span aria-hidden="true"> {guest}</span></span>
        <span aria-hidden="true">{guest}</span>
        <span aria-hidden="true">{guest} {guest}</span>
        <span aria-hidden="true">{guest} {guest}</span>
        <span aria-hidden="true">{guest}</span>
      </> : guest}
    </span>{" "}
    <span className={s.topic}>about {topic}</span>
  </>;
}

function Cover({ story, priority, single = false }: {
  story: Interview; priority: boolean; single?: boolean
}) {
  const Heading = single ? "h1" : "h2";
  return <>
    <div className={s.cover} data-guest={story.guest}>
      <img src={`/media/conversations/${story.guest === "nino" ? "screen/" : ""}${story.guest}-print.webp`} alt={story.printAlt}
        width={1080} height={1350} decoding="async" loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"} />
      <Heading id={single ? "section" : undefined} lang="en" className={s.lettering} aria-label={story.title}>
        <Lettering story={story} />
      </Heading>
    </div>
  </>;
}

function Feed() {
  return <ol className={s.feed}>
    {interviews.map((story, i) => <li key={story.id} data-channel={story.guest}>
      <a href={articlePath(story.section)} aria-label={story.title}>
        <div className={s.listCover}>
          <Cover story={story} priority={i === 0} />
        </div>
        <div className={s.exchange}>
          <Line story={story} index={0} />
          <Line story={story} index={1} />
        </div>
      </a>
    </li>)}
  </ol>;
}

type FeedOptions = {current: number; entry: ReactNode};

function Reel({story, index, active, entry}: {
  story: Interview; index: number; active: boolean; entry: ReactNode
}) {
  const {recent, cursor} = useChat(story, active);
  return <li data-reel={story.guest} style={{"--slot": index} as CSSProperties}
    aria-current={active ? "true" : undefined}>
    <a href={articlePath(story.section)} aria-label={story.title} className={s.window}>
      <div className={s.stage}>
        <Cover story={story} priority={index < 2} />
      </div>
      {active && entry}
      {active && <Players story={story} recent={recent} />}
    </a>
    {active && <ReelChat story={story} recent={recent} cursor={cursor} />}
  </li>;
}

export function HomeFeed({current, entry}: FeedOptions) {
  return <nav className={s.home} aria-labelledby="section">
    {current >= 0 && <Montage post={current} />}
    <h1 id="section" lang="en">blank generation</h1>
    <ol className={s.reels}>
      {interviews.map((story, i) =>
        <Reel key={story.id} story={story} index={i} active={current === i} entry={entry} />
      )}
    </ol>
  </nav>;
}

// Each break follows a complete question and reply, in both languages.
// Counts refer to exchanges following the introduction.
const photoBreaks = {
  siro: [{ after: 3, photo: 4, format: "flash" }, { after: 6, photo: 5, format: "screen" }],
  leda: [{ after: 3, photo: 3, format: "paper" }, { after: 6, photo: 4, format: "aisle" }],
  nino: [{ after: 2, photo: 3, format: "film" }, { after: 6, photo: 5, format: "paper" }],
} as const;

type Plate = (typeof photoBreaks)[keyof typeof photoBreaks][number];

function Photograph({ story, plate }: { story: Interview; plate: Plate }) {
  const { photo, format } = plate;
  const dir = format === "screen" ? "screen/" : "";
  return <figure className={s.frame} data-format={format}>
    <img alt={story.photos[photo - 1]} src={`/media/conversations/${dir}${story.guest}-${photo}.webp`}
      decoding="async" loading="lazy" />
  </figure>;
}

function Transcript({ story }: { story: Interview }) {
  const breaks = photoBreaks[story.guest];
  return <div className={s.stream} data-channel={story.guest}>
    {Array.from({ length: story.lines.length / 2 }, (_, index) => {
      const plate = breaks.find(item => item.after === index);
      return <div key={index} data-turn="" data-intro={index === 0 ? "" : undefined}>
        <div className={s.exchange}>
          <Line story={story} index={2 * index} />
          <Line story={story} index={2 * index + 1} />
        </div>
        {plate && <Photograph story={story} plate={plate} />}
      </div>;
    })}
  </div>;
}

function Story({ story, next }: { story: Interview; next: Interview }) {
  return <article>
    <Cover story={story} priority single />
    <Transcript story={story} />
    <nav className={s.next} lang="en" aria-label="Altre interviste">
      <a href="/directory/">studio gagarin</a>
      <a href={articlePath(next.section)}>{next.title} →</a>
    </nav>
  </article>;
}

type Props = { article: Interview | null; next: Interview | null; ref: Ref<HTMLElement> };
export function Journal({ article, next, ref }: Props) {
  return <section className={s.scroll} ref={ref} tabIndex={-1} aria-labelledby="section">
    <div className={s.strip}>
      {article && next ? <Story story={article} next={next} /> : <Feed />}
    </div>
  </section>;
}

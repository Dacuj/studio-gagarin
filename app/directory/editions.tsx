"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { articlePath, interviews, prints, printPath, type PrintSlug } from "./contents";
import { HomeFeed, Journal } from "./journal";
import { useEntry } from "./ritagli";
import { Product } from "./product";
import { Casting } from "./casting";
import { arrivalMs, bareFace, stillFace, usePortrait } from "./portrait";
import { Selection } from "./selection";
import { Wordmark } from "./wordmark";
import { bindPaging } from "./reel-input";
import { ManifestoText } from "./manifesto";
import { Maxxing } from "./maxxing";
import s from "./editions.module.css";

type View = "salvati" | "manifesto" | "directory" | "interviews" | "prints" | PrintSlug | number;
const mark = "studio " + "ga".repeat(19);
const paths = new Map<string, View>([
  ["/", "directory"], ["/articles/", "interviews"], ["/directory/", "directory"], ["/shop/", "prints"],
  ["/salvati/", "salvati"], ["/manifesto/", "manifesto"], ["/index/", "directory"], ["/credits/", "directory"],
]);
interviews.forEach(({section}, i) => paths.set(articlePath(section), i));
prints.forEach(({slug}) => paths.set(printPath(slug), slug));

function pageAt(path: string) {
  return paths.get(path) ?? paths.get(`${path}/`);
}

type Intro = { arriving?: boolean };
function Directory({initial, arriving = false}: {initial: View} & Intro) {
  const [revealed, setRevealed] = useState(!arriving);
  const [view, setView] = useState(initial);
  const [away, setAway] = useState(false);
  const [reel, setReel] = useState(-1);
  const home = view === "directory";
  const article = typeof view === "number" ? interviews[view] : null;
  const productIndex = prints.findIndex(item => item.slug === view);
  const product = prints[productIndex];
  const manifesto = view === "manifesto";
  const saved = view === "salvati";
  const shopping = view === "prints";
  const {canvas, accelerate} = usePortrait(!saved && (!arriving || revealed));
  const journal = !!article || view === "interviews";
  const next = typeof view === "number" ? interviews[(view + 1) % interviews.length] : null;
  const face = useRef<HTMLDivElement>(null);
  const notes = useRef<HTMLElement>(null);
  const lastReel = useRef(-1);
  const previous = useRef<DOMRect | null>(null);
  const motion = useRef<Animation | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const paging = useRef<ReturnType<typeof bindPaging> | null>(null);
  const travel = useRef<HTMLDivElement>(null);

  const entry = useEntry(home ? interviews[reel]?.guest : undefined);

  // One native gesture drives both the portrait and the covers. Each
  // snap area stays the same size even as the photos expand inside it.
  useLayoutEffect(() => {
    const feed = viewport.current;
    const space = travel.current;
    const logo = face.current;
    const header = logo?.closest("header");
    if (!home || !feed || !space || !logo || !header) return;
    const screens = Array.from(feed.querySelectorAll<HTMLElement>("[data-reel]"));
    let first = 0, height = 0, previousProgress = -1, active = -2;
    let atRest = true;
    const paint = () => {
      const top = Math.max(0, feed.scrollTop);
      const progress = top >= first - 1 ? 1 : top / first;
      if (previousProgress !== progress) {
        if (previousProgress >= 0) motion.current?.cancel();
        if (previousProgress === 1) accelerate.current(false);
        feed.style.setProperty("--progress", String(progress));
        if (previousProgress < 0 || (previousProgress === 0) !== (top === 0)) setAway(top > 0);
        previousProgress = progress;
      }
      const index = top < first * .78 ? -1 : Math.max(0, Math.min(screens.length-1, Math.round((top-first)/height)));
      atRest = index < 0 ? top <= 1 : Math.abs(top - first - index * height) <= 1.5;
      if (active !== index) {
        active = index;
        lastReel.current = index;
        setReel(index);
      }
    };
    const measure = () => {
      const page = screens[0].getBoundingClientRect().height;
      const offset = feed.scrollHeight - feed.clientHeight - (screens.length-1) * page;
      const resized = height !== page || first !== offset;
      height = page;
      first = offset;
      if (height < 1 || first < 1) return;
      header.style.setProperty("--ratio", String(space.getBoundingClientRect().width / Math.max(1, logo.offsetHeight)));
      // Mobile browser bars can resize the viewport halfway through a
      // swipe. Preserve the native drag and only re-centre a resting reel.
      if (resized && atRest && lastReel.current >= 0) feed.scrollTop = first + lastReel.current * height;
      paint();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(feed);
    observer.observe(space);
    observer.observe(screens[0]);
    paging.current = bindPaging(feed, () => [0, ...screens.map((_, i) => first + i * height)]);
    feed.addEventListener("scroll", paint, {passive: true});
    return () => {
      paging.current?.destroy();
      paging.current = null;
      observer.disconnect();
      feed.removeEventListener("scroll", paint);
      header.style.removeProperty("--ratio");
      feed.style.removeProperty("--progress");
    };
  }, [home, accelerate]);

  // Move the real logo so the last pose lands exactly in the grid, including
  // on phones where the browser's visible height and safe areas vary.
  useLayoutEffect(() => {
    const logo = face.current;
    if (!arriving || !logo || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = logo.getBoundingClientRect();
    const {width, height} = logo.closest("main")!.getBoundingClientRect();
    const scale = Math.min(2.2, width * 1.1 / box.width, height * .83 / box.height);
    const dx = width * .522 - box.left - box.width / 2;
    const dy = height * .51 - box.top - box.height / 2;
    const start = `translate(${dx}px,${dy}px) rotate(-3.5deg) scale(${scale})`;
    const arrival = logo.animate([
      {transform: start},
      {transform: start, offset: .345, easing: "cubic-bezier(.55,.01,.13,1)"},
      {transform: "translate(0,0) rotate(0) scale(1)"},
    ], {duration: arrivalMs});
    return () => arrival.cancel();
  }, [arriving]);

  const change = useCallback((dest: View) => {
    previous.current = face.current?.firstElementChild?.getBoundingClientRect() ?? null;
    setView(dest);
  }, []);

  useEffect(() => {
    history.replaceState({...history.state, gaIndex: true}, "");
    const restore = () => change(pageAt(location.pathname) ?? initial);
    window.addEventListener("ga:section", restore);
    return () => window.removeEventListener("ga:section", restore);
  }, [initial, change]);

  useLayoutEffect(() => {
    const from = previous.current;
    const logo = face.current;
    previous.current = null;
    if (!logo || !from) return;
    motion.current?.cancel();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // The large home portrait already has its own travel animation.
    const to = logo.firstElementChild!.getBoundingClientRect();
    const compactWidth = (travel.current ?? logo).getBoundingClientRect().width;
    accelerate.current(from.width > 0 && to.width > 0 && Math.max(from.width, to.width) <= compactWidth + 1);
    // Only animate between pages. A scroll immediately takes control back.
    const timing = {duration: home ? 620 : 780, easing: "cubic-bezier(.61,.03,.18,1)"};
    if (to.width === 0 || (Math.abs(to.width - from.width) < 1 && Math.abs(to.top - from.top) < 1)) return;
    const distance = from.top + from.height / 2 - to.top - to.height / 2;
    const scale = from.width / to.width;
    motion.current = logo.animate([
      {transform: `translateY(${distance}px) scale(${scale})`},
      {transform: `translateY(${distance * .48}px) scale(${1 + (scale - 1) * (home ? .6 : .37)})`, offset: .52},
      {transform: "translateY(0) scale(1)"},
    ], timing);
  }, [view, home, accelerate]);

  useLayoutEffect(() => {
    const name = saved ? "i love maxxing" : manifesto ? "manifesto" : article?.title ?? product?.name ?? (view === "prints" ? "shop" : view === "interviews" ? "blank generation" : "");
    document.title = name ? name + " / " + mark : mark;
    if (!arriving) {
      const tint = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
      document.querySelectorAll('meta[name="theme-color"]').forEach(tag => tag.setAttribute("content", tint));
    }
    if (view === "directory") viewport.current?.focus({preventScroll: true});
    if (notes.current) {
      notes.current.scrollTop = history.state?.feedScroll ?? 0;
      notes.current.focus({preventScroll: true});
    }
  }, [article, product, view, arriving, manifesto, saved]);

  const navigate = (event: MouseEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>("a[href]");
    if (!link || link.origin !== location.origin || link.target) return;
    if (link.pathname === "/home-video/") {
      // The film uses a real document visit, even after history.replaceState.
      event.preventDefault();
      location.assign(link.href);
      return;
    }
    const dest = pageAt(link.pathname);
    if (dest === undefined) return;
    event.preventDefault();
    const strip = link.closest<HTMLElement>("[data-reel]");
    if (home && reel >= 0 && strip && !strip.hasAttribute("aria-current") && event.detail) {
      // The visible strip is a shortcut to its slide, never a surprise page change.
      const which = interviews.findIndex(item => item.guest === strip.dataset.reel);
      if (which >= 0) paging.current?.step(which - reel);
      return;
    }
    if ((manifesto || saved) && link.hasAttribute("data-close") && history.state?.fromFeed) {
      history.back();
      return;
    }
    if (dest === "directory" && view === dest) {
      paging.current?.top();
      return;
    }
    if (location.pathname !== link.pathname) {
      if (journal) history.replaceState({...history.state, feedScroll: notes.current?.scrollTop}, "");
      history.pushState({gaIndex: true, fromFeed: dest === "manifesto" || dest === "salvati"}, "", link.pathname);
    }
    if (dest !== view) change(dest);
  };

  if (saved) return <main className="directory" data-view="salvati" data-palette="art" onClick={navigate}>
    <Maxxing />
  </main>;

  const parent = product ? {href: "/shop/", label: "shop"} : {href: "/directory/", label: "indice"};

  return <main className={`directory ${s.paper}`} data-view={article ? "notes" : product ? "product" : view}
    data-palette={journal || manifesto ? "conversation" : home ? "broadcast" : product ? "shop-" + product.slug : "shop"} data-journal={journal || undefined}
    data-reeling={home && reel >= 0 ? "" : undefined} data-compact={!home || undefined} onClick={navigate} inert={arriving}>
    {arriving && <div aria-hidden="true" className={s.shutter} />}
    <div className={s.viewport} ref={viewport} data-home-feed={home ? "" : undefined} tabIndex={home ? -1 : undefined}>
      <header className={s.head}>
        {!home ? <nav className={s.reading} aria-label="Sezioni">
          <a href="/directory/">studio gagarin</a>
          {view === "interviews" ? <h1 lang="en" id="section">blank generation</h1>
            : null}
          {manifesto ? <a href="/directory/" data-close="" className={s.shopLink}>chiudi</a>
            : shopping ? <h1 id="section" lang="en">shop</h1>
            : <a className={s.shopLink} href="/shop/" lang="en">shop</a>}
        </nav> : <nav className={s.masthead} aria-label="Sezioni">
          <Wordmark />
          {reel >= 0 && <span aria-hidden="true" className={s.channel} data-channel-title={interviews[reel].guest}>
            blank generation
            <span>{interviews[reel].guest}</span>
          </span>}
          <a className={s.shopLink} href="/shop/" lang="en">shop</a>
        </nav>}
        <div className={s.logo} ref={face}>
          <a href={!home || away ? parent.href : "/home-video/"} aria-label={!home ? parent.label : away ? "Torna in cima" : "Guarda il film di Studio Gagarin"}>
            {/* Start the turn at the reveal, while the face is still moving up. */}
            <span className={s.rotor} onAnimationStart={arriving ? () => setRevealed(true) : undefined}>
              <canvas ref={canvas} width={384} height={384} aria-hidden="true" />
              <img src={stillFace} width={384} height={384} fetchPriority="high"
                alt="Gagarin in bianco e nero con la scritta Gagagag in giallo acido" />
            </span>
            {arriving && <img className={s.imprint} src={bareFace} alt="" width={1080} height={1080}
              draggable={false} aria-hidden="true" />}
            <Selection />
          </a>
        </div>
      </header>
      {home && <>
        <div className={s.travel} ref={travel} aria-hidden="true" />
        <HomeFeed current={reel} entry={entry} />
        <div role="group" aria-label="Scorri le conversazioni" className={s.pager}>
          {[-1, 1].map(by => {
            const up = by < 0;
            const disabled = up ? reel < 0 : reel >= interviews.length - 1;
            return <button key={by} type="button" data-step={by}
              aria-label={up ? (reel === 0 ? "Torna in cima" : "Post precedente") : "Post successivo"}
              aria-disabled={disabled} onClick={() => { if (!disabled) paging.current?.step(by); }}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 16 12 8 20 16" />
              </svg>
            </button>;
          })}
        </div>
      </>}
    </div>
    {manifesto && <ManifestoText ref={notes} />}
    {shopping && <Casting />}
    {product && <Product index={productIndex} key={product.slug} />}
    {journal && <Journal ref={notes} key={article?.id ?? "feed"} article={article} next={next} />}
  </main>;
}

export function Index(props: Intro) { return <Directory initial="directory" {...props} />; }
export function Manifesto() { return <Directory initial="manifesto" />; }
export function Interviews() { return <Directory initial="interviews" />; }
export function Prints() { return <Directory initial="prints" />; }
export function Print({slug}: {slug: PrintSlug}) { return <Directory initial={slug} />; }
export function Notes({index}: {index:number}) { return <Directory initial={index} />; }
export function Saved() { return <Directory initial="salvati" />; }

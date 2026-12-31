"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { filmPath, player, type Stage } from "./player";
import { backupFrames } from "./backup-frames";
import { Label } from "../directory/players";
import { Index } from "../directory/editions";
import { arrivalMs, bareFace, rotatingFace, stillFace } from "../directory/portrait";
import s from "./prologue-video.module.css";

export function PrologueVideo() {
  const [visit, setVisit] = useState(0);
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted && ["/", "/home-video/", "/home-video"].includes(location.pathname)) setVisit(n => n + 1);
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  return <Screening key={visit} retry={() => setVisit(n => n+1)} />;
}

function Loading({progress}: {progress: number | null}) {
  return <div data-loading="" className={s.loading} role="status" aria-label="Caricamento del video">
    <div className={s.console} aria-hidden="true">
      <img src="/media/players/00.png?gb32" alt="" width={64} height={64} draggable={false} />
      <div className={s.readout}>
        <div className={s.row}>
          <Label name="video loading" className={s.pixels} />
          <span className={s.count}>{progress === null ? "···" : progress + "%"}</span>
        </div>
        <div className={s.meter} data-indeterminate={progress === null || undefined}>
          {Array.from({length: 12}, (_,i) =>
            <i key={i} data-full={progress !== null && i < Math.floor(progress * 12 / 100) ? "" : undefined} />)}
        </div>
      </div>
    </div>
  </div>;
}

// Each row pairs three poses with one line of raster lettering. The two
// generated sheets have uneven gutters, so store the row tops separately.
const dancers = "/media/prologue/modem-dancers.webp";
const lettering = "/media/prologue/modem-type.webp";
const replies = [
  { line: "NO SKIPS, BABY!",    poseY: "0%",     typeY: "3.6%" },
  { line: "10 SECONDS TOO LONG?", poseY: "20%",  typeY: "23.5%", eyes: true },
  { line: "dopamine can wait",  poseY: "38.7%",  typeY: "42%" },
  { line: "I GET PAID PER TAP", poseY: "59.7%",  typeY: "59.5%" },
  { line: "SKIP DENIED",        poseY: "80%",    typeY: "79%" },
];

type Tap = {x: number; y: number; attempt: number};

function Retort({x, y, attempt}: Tap) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timeout = window.setTimeout(() => setVisible(false), 1600);
    return () => clearTimeout(timeout);
  }, []);

  if (!visible) return null;
  const {line, poseY, typeY, eyes} = replies[(attempt - 1) % replies.length];
  return <span className={s.retort} data-below={y < 114 || undefined}
    style={{"--tap-x": x + "px", "--tap-y": y + "px"} as CSSProperties}>
    <span className={s.dancer} data-eyes={eyes}>
      <img src={dancers} alt="" draggable={false} style={{transform: `translateY(-${poseY})`}} />
    </span>
    <span className={s.lettering}>
      <img src={lettering} alt={line} draggable={false} style={{transform: `translateY(-${typeY})`}} />
    </span>
  </span>;
}

function Screening({retry}: {retry: () => void}) {
  const film = useRef<HTMLVideoElement>(null);
  const frames = useRef<HTMLCanvasElement>(null);
  const [entered, setEntered] = useState(false);
  const [finished, setFinished] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const [progress, setProgress] = useState<number | null>(null);
  const [backup, setBackup] = useState("");
  const [tap, setTap] = useState<Tap | null>(null);
  const [stage, setStage] = useState<Stage>("loading");
  const controls = useRef<ReturnType<typeof player> | null>(null);
  const entering = useRef(false);
  const enter = useCallback(() => {
    // The final sample and ended may both fire.
    if (entering.current) return;
    entering.current = true;
    setEntered(true);
    try {
      history.replaceState({gaIndex: true}, "", "/directory/");
    } catch {
      // Navigation state must never keep the final video frame on screen.
    }
  }, []);

  useEffect(() => {
    const video = film.current;
    if (!video || entered) return;
    const current = player(video, setStage, enter, setWaiting, setProgress);
    controls.current = current;
    return () => {
      controls.current = null;
      current.stop();
    };
  }, [entered, enter]);

  // Only the blocked mobile player mounts a canvas. Keep the finite WebP
  // for browsers that cannot decode or draw the first sheet.
  useEffect(() => {
    if (entered || stage !== "backup" || !frames.current || !controls.current) return;
    const controller = new AbortController();
    const {signal} = controller;
    let url = "";
    const animation = async () => {
      try {
        const response = await fetch(filmPath + "-mobile.webp", {signal});
        if (!response.ok) throw new Error(String(response.status));
        const bytes = await response.blob();
        if (signal.aborted) return;
        // A fresh URL avoids reusing the last decoded frame on a repeat visit.
        url = URL.createObjectURL(bytes.slice(0, bytes.size, "image/webp"));
        setBackup(url);
      } catch { if (!signal.aborted) controls.current?.fail(); }
    };
    const stop = backupFrames(frames.current, controls.current, animation);
    return () => {
      stop();
      controller.abort();
      if (url) URL.revokeObjectURL(url);
      setBackup("");
    };
  }, [stage, entered]);

  // Warm the two matching front views during playback. Let the much
  // larger rotating WebP wait for the movie to start.
  useEffect(() => {
    if (entered) return;
    const sources = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? [stillFace] : [bareFace, stillFace];
    const images = sources.map(src => {
      const image = new Image();
      image.src = src;
      void image.decode().catch(() => {});
      return image;
    });
    return () => images.forEach(image => image.removeAttribute("src"));
  }, [entered]);

  // Preload the original poses during the film, then start playback on reveal.
  useEffect(() => {
    if (stage !== "running" && stage !== "backup") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const poses = new Image();
    poses.fetchPriority = "low";
    poses.src = rotatingFace;
    void poses.decode().catch(() => {});
    return () => poses.removeAttribute("src");
  }, [stage]);

  useEffect(() => {
    if (!entered || finished) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setFinished(true);
      return;
    }
    const end = window.setTimeout(() => setFinished(true), arrivalMs);
    return () => clearTimeout(end);
  }, [entered, finished]);

  return <>
    {!entered && <section id="story" className={s.stage}
      aria-label="Studio Gagarin. Il film contiene lampi e rapidi cambi di colore."
      onContextMenu={event => event.preventDefault()}>
      <div className={s.screen} onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0 || waiting || stage === "failed" || entering.current) return;
        const {clientX: x, clientY: y} = event;
        setTap(last => ({x, y, attempt: (last?.attempt ?? 0) + 1}));
      }}>
        <figure className={s.film}>
          <video id="studio-gagarin" ref={film} className={s.video}
            width={1620} height={1080} playsInline muted preload="auto" draggable={false}
            disablePictureInPicture disableRemotePlayback tabIndex={-1}
            aria-label="Studio Gagarin">
            <track kind="captions" src={filmPath + "-en.vtt"} srcLang="en" label="English" default />
          </video>
          {stage === "backup" && backup
            ? <picture className={s.cover} aria-hidden="true" key={backup}>
                <img src={backup} alt="" onLoad={() => controls.current?.coverLoaded()} onError={() => controls.current?.fail()} />
              </picture>
            : stage === "poster" && <picture className={s.cover} aria-hidden="true">
                <source media="(max-aspect-ratio: 24/25)" srcSet={filmPath + "-mobile.jpg"} />
                <img src={filmPath + ".jpg"} alt="" fetchPriority="high"
                  onLoad={() => controls.current?.coverLoaded()} onError={() => controls.current?.fail()} />
              </picture>}
          {stage === "backup" && !backup &&
            <canvas ref={frames} className={s.frames} aria-hidden="true" width={360} height={640} />}
          <figcaption id="film-text" lang="en" hidden>
            We are the scum of the city. We were left behind. Yet we have each other.
            What else matters ? Studio Gagarin. Prologue for a disconnected youth. GA GA GA GA GA…
          </figcaption>
        </figure>
      </div>
      {!waiting && stage !== "failed" && <>
        <img hidden alt="" src={dancers} fetchPriority="low" decoding="async" />
        <img hidden alt="" src={lettering} fetchPriority="low" decoding="async" />
      </>}
      <div role="status" lang="en" aria-atomic="true" className={s.aside}>
        {tap && !waiting && stage !== "failed" && <Retort key={tap.attempt} {...tap} />}
      </div>
      {waiting && <Loading progress={progress} />}
      {stage === "failed" && <div className={s.error} role="alert">
        <p>video non disponibile</p>
        <button type="button" onClick={retry}>riprova</button>
      </div>}
    </section>}
    {entered && <Index arriving={!finished} />}
  </>;
}

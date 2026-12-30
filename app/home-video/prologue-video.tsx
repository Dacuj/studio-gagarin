"use client";
import { useCallback, useEffect, useRef, useState } from "react";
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

function Screening({retry}: {retry: () => void}) {
  const film = useRef<HTMLVideoElement>(null);
  const frames = useRef<HTMLCanvasElement>(null);
  const [entered, setEntered] = useState(false);
  const [finished, setFinished] = useState(false);
  const [muted, setMuted] = useState(true);
  const [waiting, setWaiting] = useState(true);
  const [progress, setProgress] = useState<number | null>(null);
  const [backup, setBackup] = useState("");
  const [rotation, setRotation] = useState(stillFace);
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
    const current = player(video, setStage, setMuted, enter, setWaiting, setProgress);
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

  // Warm the bytes without creating an animated image. Safari can advance a
  // preloaded WebP while it is offscreen. Each visit gets a fresh first frame.
  useEffect(() => {
    if (stage !== "running" && stage !== "backup") return;
    const controller = new AbortController();
    const {signal} = controller;
    let url: string | undefined;
    fetch(rotatingFace, {signal, priority: "low"})
      .then(response => {
        if (!response.ok) throw new Error(String(response.status));
        return response.blob();
      })
      .then(bytes => {
        if (signal.aborted) return;
        url = URL.createObjectURL(bytes);
        setRotation(url);
      })
      .catch(() => { if (!signal.aborted) setRotation(rotatingFace); });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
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

  const sound = () => controls.current?.sound();
  const action = muted ? "Attiva l’audio" : "Disattiva l’audio";

  return <>
    {!entered && <section id="story" className={s.stage}
      aria-label="Studio Gagarin. Il film contiene lampi e rapidi cambi di colore."
      onContextMenu={event => event.preventDefault()}>
      <div className={s.screen}>
        <figure className={s.film}>
          <video id="studio-gagarin" ref={film} className={s.video}
            width={1620} height={1080} playsInline preload="auto" draggable={false}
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
      {waiting && <Loading progress={progress} />}
      {stage === "failed" ? <div className={s.error} role="alert">
        <p>video non disponibile</p>
        <button type="button" onClick={retry}>riprova</button>
      </div> : <button id="sound" className={s.sound} onClick={sound} type="button" title={action} aria-label={action} aria-pressed={!muted}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M3 9H7L12 5V19L7 15H3Z" fill="currentColor" />
          <path d={muted ? "m16 9 6 6m0-6-6 6" : "M15 8Q19 12 15 16M18 5Q25 12 18 19"} />
        </svg>
      </button>}
    </section>}
    {entered && <Index arriving={!finished} rotation={rotation} />}
  </>;
}

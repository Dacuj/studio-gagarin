import { backupTrack } from "./backup-track";

const portrait = "(max-aspect-ratio: 24/25)";
export const filmPath = "/media/prologue/studio-gagarin-18";
export type Stage = "loading" | "running" | "poster" | "backup" | "failed";
const duration = 10; // seconds, 240 frames at 24 fps

// Read the actual byte count when the server supplies a size. An unknown
// length shows the travelling indicator instead of an invented percentage.
async function download(src: string, signal: AbortSignal, progress: (n: number | null) => void) {
  const response = await fetch(src, {signal});
  if (!response.ok) throw new Error(String(response.status));
  const size = Number(response.headers.get("content-length"));
  if (!size || !response.body || response.headers.has("content-encoding")) return response.blob();
  const reader = response.body.getReader();
  const pieces: BlobPart[] = [];
  let received = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    received += value.byteLength;
    pieces.push(value);
    if (!signal.aborted) progress(Math.min(100, Math.floor(100 * received / size)));
  }
  return new Blob(pieces, {type:"video/mp4"});
}

export function player(video: HTMLVideoElement, setStage: (stage: Stage) => void,
  setMuted: (muted: boolean) => void, enter: () => void,
  setWaiting: (waiting: boolean) => void, progress: (n: number | null) => void) {
  const upright = matchMedia(portrait);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const opts = {signal: events.signal};
  const phone = navigator.maxTouchPoints > 0 || matchMedia("(pointer: coarse)").matches;
  let stage: Stage = "loading";
  let cut: AbortController | undefined;
  let localURL: string | undefined;
  let ready = false;
  let position = 0;
  let retry = 0;
  let lastFrame = 0;
  let watch = 0;
  let start = 0;
  let elapsed = 0;
  let buffered = false;
  let audio: ReturnType<typeof backupTrack> | undefined;
  const hidden = () => document.hidden || events.signal.aborted;
  const backupTime = () => elapsed + (start ? (performance.now() - start) / 1000 : 0);
  const audioClock = () => {
    if (hidden()) return null;
    if (start) return backupTime();
    return stage === "running" && !video.paused && video.readyState >= 2 ? video.currentTime : null;
  };
  function display(next: Stage) {
    stage = next;
    setStage(next);
    setWaiting(next === "loading" || next === "backup" || next === "poster");
    if (next !== "loading") progress(null);
    audio?.sync();
  }
  function stopTimers() {
    clearTimeout(watch);
    clearTimeout(retry);
    clearTimeout(lastFrame);
  }
  function freeze() {
    elapsed = backupTime();
    start = 0;
    clearTimeout(lastFrame);
    audio?.pause();
  }

  // The fallback clock starts only with real pictures, and stops when the
  // document is hidden or the next sheet has not arrived yet.
  function coverLoaded() {
    if (stage !== "backup" && stage !== "poster") return;
    buffered = true;
    setWaiting(false);
    if (hidden() || start) return;
    start = performance.now();
    audio?.sync();
    lastFrame = window.setTimeout(() => {
      if (!hidden() && buffered && start) enter();
    }, Math.ceil((duration - elapsed) * 1000));
  }
  function buffer() {
    if (stage !== "backup") return;
    freeze();
    buffered = false;
    setWaiting(true);
  }
  function fail() {
    if (events.signal.aborted) return;
    stopTimers();
    freeze();
    ready = false;
    video.pause();
    display("failed");
  }
  function fallback() {
    if (!ready || events.signal.aborted) return;
    stopTimers();
    ready = false;
    video.pause();
    video.muted = true;
    if (!audio) setMuted(true);
    if (upright.matches) {
      elapsed = Math.max(position, video.currentTime || 0);
      display("backup");
    } else fail();
  }

  // Safari sometimes stops on the last sample without firing ended. Only
  // arm the short end guard once that sample has actually been reached.
  function atEnd() {
    return ready && (video.ended || video.readyState >= 2) && !video.seeking && video.currentTime >= duration - 1/24 - .001;
  }
  function checkEnd() {
    if (hidden() || !atEnd() || lastFrame) return;
    lastFrame = window.setTimeout(() => {
      lastFrame = 0;
      if (!hidden() && atEnd()) enter();
    }, 75);
  }
  function observe() {
    clearTimeout(watch);
    if (!ready || hidden()) return;
    const before = video.currentTime;
    watch = window.setTimeout(() => {
      if (hidden() || !ready) return;
      if (atEnd()) return checkEnd();
      if (video.currentTime === before) {
        setWaiting(true);
        audio?.pause();
        if (video.error || (localURL && video.readyState >= 2 && !video.paused)) return fallback();
        if (video.paused) void play();
      }
      observe();
    }, 3600);
  }
  function running() {
    if (!ready || hidden() || video.paused || video.seeking || video.readyState < 2) return;
    if (stage !== "running") {
      display("running");
      if (!audio) setMuted(video.muted);
    }
    setWaiting(false);
    audio?.sync();
    checkEnd();
  }
  async function play() {
    if (!ready || hidden()) return;
    if (atEnd()) return checkEnd();
    const current = cut;
    observe();
    try {
      await video.play();
    } catch {
      if (current !== cut || hidden() || !ready || !video.paused) return;
      if (!video.muted && !video.error) {
        video.muted = true;
        try { await video.play(); return; } catch { /* try frame sheets */ }
      }
      if (current === cut && !hidden() && video.paused) fallback();
    }
  }

  async function selectCut() {
    if (atEnd()) return checkEnd();
    if (stage === "backup") position = backupTime();
    else if (ready && video.readyState >= 1) position = video.currentTime;
    cut?.abort();
    cut = new AbortController();
    const {signal} = cut;
    const vertical = upright.matches;
    const base = filmPath + (vertical ? "-mobile" : "");
    const src = base + (vertical ? "-light.mp4" : ".mp4");
    ready = false;
    stopTimers();
    freeze();
    buffered = false;
    elapsed = 0;
    video.pause();
    video.removeAttribute("src");
    if (localURL) URL.revokeObjectURL(localURL);
    localURL = undefined;
    video.poster = base + ".jpg";
    progress(null);
    if (reduce.matches) {
      video.muted = true;
      if (!audio) setMuted(true);
      display("poster");
      return;
    }
    display("loading");
    // A complete, local file prevents mid-title stalls and makes WebKit
    // seeking reliable even on hosts that ignore byte ranges.
    try {
      const file = await download(src,signal,progress);
      if (signal.aborted) return;
      localURL = URL.createObjectURL(file.slice(0, file.size, "video/mp4"));
    } catch {
      if (signal.aborted) return;
      // The native player can still read sources when fetch is restricted.
      progress(null);
    }
    ready = true;
    video.src = localURL ?? src;
    void play();
  }

  video.playsInline = true;
  video.defaultMuted = phone || upright.matches;
  video.muted = video.defaultMuted;
  setMuted(video.muted);
  if (video.textTracks[0]) video.textTracks[0].mode = "hidden";
  video.addEventListener("loadedmetadata", () => {
    if (position > 0 && position < video.duration) video.currentTime = position;
    position = 0;
  }, opts);
  video.addEventListener("playing", running, opts);
  video.addEventListener("seeked", running, opts);
  video.addEventListener("timeupdate", running, opts);
  video.addEventListener("ended", () => {
    if (!hidden() && atEnd()) enter();
  }, opts);
  video.addEventListener("waiting", () => {
    if (ready && !atEnd()) {
      setWaiting(true);
      audio?.pause();
    }
  }, opts);
  video.addEventListener("volumechange", () => { if (!audio) setMuted(video.muted); }, opts);
  video.addEventListener("error", () => { if (video.error) fallback(); }, opts);
  video.addEventListener("pause", () => {
    if (atEnd()) return checkEnd();
    if (video.paused && ready && !hidden()) {
      clearTimeout(retry);
      retry = window.setTimeout(() => { if (video.paused) void play(); }, 180);
    }
  }, opts);
  upright.addEventListener("change", selectCut, opts);
  reduce.addEventListener("change", selectCut, opts);
  const resume = () => {
    if (document.hidden) {
      stopTimers();
      freeze();
      video.pause();
    } else if (atEnd()) checkEnd();
    else if (stage === "loading" || stage === "running") {
      if (video.paused) void play();
      else observe();
    } else if (buffered) coverLoaded();
  };
  document.addEventListener("visibilitychange", resume, opts);
  window.addEventListener("pageshow", resume, opts);
  void selectCut();

  return {
    backupTime, coverLoaded, buffer, fail,
    sound() {
      if (events.signal.aborted || atEnd()) return;
      if (stage === "loading" && !audio && !video.muted) {
        video.muted = true;
        setMuted(true);
        return;
      }
      if (stage === "running" && !audio) {
        video.muted = !video.muted;
        setMuted(video.muted);
        if (video.paused) void play();
        return;
      }
      video.muted = true;
      audio ??= backupTrack(filmPath + ".m4a", audioClock, setMuted, events.signal);
      void audio.toggle();
    },
    stop() {
      events.abort();
      cut?.abort();
      stopTimers();
      ready = false;
      video.pause();
      video.removeAttribute("src");
      video.load();
      if (localURL) URL.revokeObjectURL(localURL);
    }
  };
}

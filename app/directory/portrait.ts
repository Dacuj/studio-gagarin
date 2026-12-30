import { useEffect, useRef } from "react";

export const stillFace = "/media/xerox-maschera-frontale.webp?v=stampa-r";
export const rotatingFace = "/media/xerox-turns.webp";
const fallbackLoop = "/media/xerox-maschera.webp?v=stampa-r";
export const bareFace = "/media/xerox-solo.png?v=stampa-r";
export const arrivalMs = 930;

const boostMs = 760;
const turnMs = 6000;

// The two sides of the print have different transparent margins. Each cell
// contains the original pixels of one 384px frame, packed twelve per row.
export function usePortrait(enabled: boolean) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const accelerate = useRef<() => void>(() => {});
  useEffect(() => {
    const screen = canvas.current;
    if (!screen || !enabled) return;
    const fallback = screen.nextElementSibling as HTMLImageElement;
    const context = screen.getContext("2d");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const sheet = new Image();
    let start = 0, offset = 0, kick = 0, frame = -1;
    let timer = 0, request = 0, failed = false;

    // Integrate an extra turn. The speed at both ends is exactly 1x.
    // If another link is opened mid-turn, resume from that precise angle.
    function extra(now: number) {
      if (!kick) return 0;
      const t = Math.min(1, Math.max(0, (now - kick) / boostMs));
      return turnMs * t * t * (3 - 2 * t);
    }
    function stop() {
      clearTimeout(timer);
      cancelAnimationFrame(request);
    }
    function paint() {
      if (!start || !context || document.hidden || reduced.matches) return;
      const now = performance.now();
      const elapsed = now - start + offset + extra(now);
      const next = Math.floor(elapsed / 50) % 120;
      if (next !== frame) {
        frame = next;
        context.clearRect(0, 0, 384, 384);
        context.drawImage(sheet, (frame % 12) * 340, Math.floor(frame / 12) * 374,
          340, 374, frame < 60 ? 14 : 30, 6, 340, 374);
        screen!.dataset.frame = String(frame);
      }
      if (kick && now - kick < boostMs) request = requestAnimationFrame(paint);
      else timer = window.setTimeout(paint, Math.max(1, 50 - elapsed % 50));
    }
    function resume() {
      stop();
      if (reduced.matches || failed) {
        delete screen!.dataset.frame;
        frame = -1;
        fallback.src = reduced.matches ? stillFace : fallbackLoop;
      } else if (!sheet.src) {
        sheet.src = rotatingFace;
      } else {
        paint();
      }
    }
    sheet.onload = () => {
      start = performance.now();
      // A quick click on a cold load can precede the first decoded frame.
      if (kick) kick = start - kick < boostMs / 2 ? start : 0;
      stop();
      paint();
    };
    sheet.onerror = () => { failed = true; resume(); };
    failed = !context;
    accelerate.current = () => {
      if (reduced.matches) return;
      energize(frame < 0 ? fallback : screen);
      stop();
      const now = performance.now();
      offset = (offset + extra(now)) % turnMs;
      kick = now;
      paint();
    };
    resume();
    document.addEventListener("visibilitychange", resume);
    reduced.addEventListener("change", resume);
    return () => {
      stop();
      accelerate.current = () => {};
      sheet.onload = sheet.onerror = null;
      document.removeEventListener("visibilitychange", resume);
      reduced.removeEventListener("change", resume);
    };
  }, [enabled]);
  return {canvas, accelerate};
}

function energize(layer: HTMLElement) {
  // Hue rotation affects the yellow ink while keeping the portrait monochrome.
  for (const effect of layer.getAnimations()) effect.cancel();
  layer.animate([
    {filter: "none"},
    {filter: "saturate(2) hue-rotate(-48deg) drop-shadow(0 0 2px #ff5ec0)", offset: .16},
    {filter: "saturate(2) hue-rotate(95deg) drop-shadow(0 0 3px #abff61)", offset: .5},
    {filter: "saturate(1.5) hue-rotate(0deg) drop-shadow(0 0 1px #e7fa25)", offset: .8},
    {filter: "none"},
  ], {duration: boostMs, easing: "ease-out"});
}

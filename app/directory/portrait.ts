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
  const accelerate = useRef<(active: boolean) => void>(() => {});
  useEffect(() => {
    const screen = canvas.current;
    if (!screen || !enabled) return;
    const fallback = screen.nextElementSibling as HTMLImageElement;
    const context = screen.getContext("2d");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let reduceMotion = reduced.matches;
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
      if (!start || !context || document.hidden || reduceMotion) return;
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
      // The selection and the extra turn share the same playback clock.
      if (kick && now - kick >= boostMs) kick = 0;
      screen!.toggleAttribute("data-boost", !!kick);
      if (kick) request = requestAnimationFrame(paint);
      else timer = window.setTimeout(paint, Math.max(1, 50 - elapsed % 50));
    }
    function resume() {
      stop();
      // Read the preference on changes, outside the animation frame.
      reduceMotion = reduced.matches;
      if (reduceMotion || failed) {
        kick = 0;
        screen!.removeAttribute("data-boost");
        delete screen!.dataset.frame;
        frame = -1;
        fallback.src = reduceMotion ? stillFace : fallbackLoop;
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
    accelerate.current = active => {
      if (reduceMotion || failed || (!active && !kick)) return;
      stop();
      const now = performance.now();
      if (start) offset = (offset + extra(now)) % turnMs;
      kick = active ? now : 0;
      paint();
    };
    resume();
    document.addEventListener("visibilitychange", resume);
    reduced.addEventListener("change", resume);
    return () => {
      stop();
      screen.removeAttribute("data-boost");
      accelerate.current = () => {};
      sheet.onload = sheet.onerror = null;
      document.removeEventListener("visibilitychange", resume);
      reduced.removeEventListener("change", resume);
    };
  }, [enabled]);
  return {canvas, accelerate};
}

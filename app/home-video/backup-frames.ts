// One static sheet per second, in reading order. WebKit can throttle an
// animated WebP independently of audio, so sample the shared clock instead.
const fps = 24;
const seconds = 10;
const columns = 4;

export function backupFrames(canvas: HTMLCanvasElement,
  clock: {coverLoaded(): void; backupTime(): number; buffer(): void; fail(): void},
  useAnimation: () => void) {
  const sheets = new Map<number, ImageBitmap>();
  const controller = new AbortController();
  const {signal} = controller;
  const context = canvas.getContext("2d");
  const {width, height} = canvas;
  let frame = -1;
  let second = -1;
  let buffering = true;
  let request = 0;

  function stop() {
    controller.abort();
    cancelAnimationFrame(request);
    sheets.forEach(sheet => sheet.close());
    sheets.clear();
  }
  function failed() {
    if (signal.aborted) return;
    stop();
    // Never rewind a partial screening if the drawing context is lost.
    if (frame < 0) useAnimation();
    else clock.fail();
  }
  async function load(index: number) {
    if (index >= seconds) return;
    try {
      const response = await fetch(`/media/prologue/frames/18-${index}.webp`, {signal});
      if (!response.ok) throw new Error(String(response.status));
      const bytes = await response.blob();
      if (signal.aborted || index < second) return;
      const sheet = await createImageBitmap(bytes);
      if (signal.aborted || index < second) return sheet.close();
      if (sheet.width !== columns * width || sheet.height !== fps / columns * height) {
        sheet.close();
        throw new Error("Invalid film sheet");
      }
      sheets.set(index, sheet);
      if (second === -1) paint();
    } catch {
      if (!signal.aborted) failed();
    }
  }
  function paint() {
    if (signal.aborted) return;
    const target = Math.floor(clock.backupTime() * fps);
    const index = Math.floor(target / fps);
    if (index >= seconds) return; // The player's deadline opens the index.
    if (index !== second) {
      // On return from a hidden tab we may have skipped the prefetched sheet.
      if (index > second + 1) void load(index);
      second = index;
      // Keep just the current sheet and the next one decoded.
      for (const [key, sheet] of sheets) {
        if (key >= index) continue;
        sheet.close();
        sheets.delete(key);
      }
      void load(index + 1);
    }
    const sheet = sheets.get(index);
    if (!sheet && !buffering) {
      buffering = true;
      clock.buffer();
    }
    if (target !== frame && sheet) {
      const x = target % columns * width;
      const y = Math.floor(target % fps / columns) * height;
      try {
        context!.drawImage(sheet, x, y, width, height, 0, 0, width, height);
      } catch {
        return failed();
      }
      if (buffering) {
        buffering = false;
        clock.coverLoaded();
      }
      frame = target;
    }
    request = requestAnimationFrame(paint);
  }
  if (context && typeof createImageBitmap === "function") void load(Math.floor(clock.backupTime()));
  else failed();
  return stop;
}

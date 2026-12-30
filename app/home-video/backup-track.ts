// The silent WebP has no native audio track. Decode the same AAC locally
// so a tap works even when WebKit can't seek or play the MP4 at all.
export function backupTrack(src: string, clock: () => number | null,
  setMuted: (muted: boolean) => void, signal: AbortSignal) {
  let context: AudioContext | undefined;
  let audio: AudioBuffer | undefined;
  let source: AudioBufferSourceNode | undefined;
  let started = 0;
  let active = false;
  let decoding = false;

  function pause() {
    source?.stop();
    source?.disconnect();
    source = undefined;
  }
  function sync() {
    if (!active || !context || !audio || signal.aborted) return;
    const time = clock();
    if (time === null || time >= audio.duration) return pause();
    if (source && Math.abs(context.currentTime - started - time) < .12) return;
    pause();
    source = context.createBufferSource();
    source.buffer = audio;
    source.connect(context.destination);
    started = context.currentTime - time;
    source.start(0, time);
  }
  function mute() {
    active = false;
    pause();
    if (!signal.aborted) setMuted(true);
  }
  async function toggle() {
    if (active) return mute();
    active = true;
    setMuted(false);
    try {
      // Unlock in the click itself, before the first network or decode await.
      context ??= new AudioContext();
      await context.resume();
      if (signal.aborted || decoding) return;
      if (!audio) {
        decoding = true;
        try {
          const response = await fetch(src, {signal});
          if (!response.ok) throw new Error(String(response.status));
          audio = await context.decodeAudioData(await response.arrayBuffer());
        } finally { decoding = false; }
      }
      sync();
    } catch { mute(); }
  }
  signal.addEventListener("abort", () => {
    pause();
    void context?.close();
  }, {once: true});
  return {toggle, sync, pause};
}

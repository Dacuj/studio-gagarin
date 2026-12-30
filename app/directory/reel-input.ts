// Stop 0 is the landing page. Stop 1 is the first full cover.
export function bindPaging(feed: HTMLElement, stops: () => number[]) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const nearest = (points: number[]) => points.reduce((best, point, i) =>
    Math.abs(feed.scrollTop - point) < Math.abs(feed.scrollTop - points[best]) ? i : best, 0);
  let timer = 0, frame = 0, destination = -1;
  let opening = false, dragging = false, x = 0, y = 0, lastY = 0, lastTime = 0, velocity = 0;
  let origin = -1, desired = 0, lastFrame = 0;
  let lastTick = -Infinity, committed = -Infinity, direction = 0, previousDelta = 0;

  const cancel = () => {
    opening = dragging = false;
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    origin = destination = -1;
  };
  const reset = () => {
    cancel();
    feed.style.removeProperty("scroll-snap-type");
  };
  const settle = (index: number, smoothStart = false) => {
    const points = stops();
    index = Math.max(0, Math.min(points.length - 1, index));
    if (index === destination) return;
    cancel();
    const start = feed.scrollTop, distance = points[index] - start;
    if (Math.abs(distance) < 1 || reduce.matches) {
      feed.scrollTop = points[index];
      reset();
      return;
    }
    destination = index;
    feed.style.scrollSnapType = "none";
    const duration = Math.min(440, 165 + Math.abs(distance) * .32);
    const time = performance.now();
    const update = (now: number) => {
      const t = Math.max(0, Math.min(1, (now-time)/duration));
      const eased = smoothStart ? t * t * (3 - 2 * t) : t * (2 - t);
      feed.scrollTop = start + distance * eased;
      if (t < 1) frame = requestAnimationFrame(update);
      else reset();
    };
    frame = requestAnimationFrame(update);
  };

  // A second deliberate command should move on from the target of an
  // unfinished slide, even if the old cover still occupies most of the view.
  const step = (by: number) => {
    const from = destination < 0 ? nearest(stops()) : destination;
    settle(from + by, destination < 0);
  };
  const keys = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    if (event.key === " " && event.target instanceof HTMLButtonElement) return;
    switch (event.key) {
      case "ArrowDown": case "PageDown": step(1); break;
      case "ArrowUp": case "PageUp": step(-1); break;
      case " ": step(event.shiftKey ? -1 : 1); break;
      case "Home": case "Escape": settle(0,true); break;
      case "End": settle(stops().length-1,true); break;
      default: return;
    }
    event.preventDefault();
  };
  const touchStart = (event: TouchEvent) => {
    reset();
    if (feed.scrollTop > 1 || event.touches.length !== 1) return;
    opening = true;
    const touch = event.touches[0];
    x = touch.clientX;
    y = lastY = touch.clientY;
    lastTime = event.timeStamp;
    velocity = 0;
  };
  const drag = (event: TouchEvent) => {
    if (!opening || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const distance = y - touch.clientY;
    if (!dragging) {
      if (Math.abs(distance) < 6 || Math.abs(distance) < Math.abs(x - touch.clientX)) return;
      dragging = true;
      feed.style.scrollSnapType = "none";
    }
    if (event.cancelable) event.preventDefault();
    velocity = (lastY - touch.clientY) / Math.max(1, event.timeStamp - lastTime);
    lastY = touch.clientY;
    lastTime = event.timeStamp;
    feed.scrollTop = Math.max(0, Math.min(stops()[1], distance));
  };
  const release = (event: TouchEvent) => {
    if (!opening) return;
    opening = false;
    if (!dragging) return;
    dragging = false;
    const first = stops()[1];
    const speed = event.timeStamp - lastTime > 85 ? 0 : velocity;
    const advance = feed.scrollTop > first * .42 || (feed.scrollTop > 38 && speed > .52);
    settle(advance && speed > -.55 ? 1 : 0);
  };

  // Trackpad motion follows the fingers. Only settle after release, and
  // never let a single gesture coast straight through the next cover.
  const follow = (now: number) => {
    const dt = Math.min(32, Math.max(1, now - lastFrame));
    lastFrame = now;
    const remaining = desired - feed.scrollTop;
    const limit = feed.clientHeight * dt / 305;
    const amount = remaining * (1 - Math.exp(-dt / 36));
    feed.scrollTop += Math.max(-limit, Math.min(limit, amount));
    frame = requestAnimationFrame(follow);
  };
  const wheel = (event: WheelEvent) => {
    const dy = event.deltaY;
    if (event.ctrlKey || event.metaKey || event.shiftKey || !event.cancelable ||
      !dy || Math.abs(dy) < Math.abs(event.deltaX)) return;
    event.preventDefault();
    const now = performance.now();
    const gap = now - lastTick;
    const sign = Math.sign(dy), size = Math.abs(dy);
    const reversed = sign !== direction;
    const notch = event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL;
    const fresh = gap > 115 || reversed;
    // Equal wheel ticks can arrive at short intervals. A decaying trackpad
    // tail must not cancel or extend the slide it just started.
    const repeated = notch || (size >= 40 && size === previousDelta && gap >= 32);
    const accelerated = size >= 24 && size > previousDelta * 2 && gap >= 24;
    lastTick = now;
    previousDelta = size;
    direction = sign;
    if (origin < 0 && !fresh && !(now - committed > 190 && (repeated || accelerated))) return;

    if (origin < 0 && (notch || size >= 48)) {
      committed = now;
      step(sign);
      return;
    }
    const points = stops();
    if (origin < 0) {
      // Ignore tiny residual bounces while an explicit step is playing.
      if (destination >= 0 && size < 4) {
        lastTick = -Infinity;
        return;
      }
      const from = destination >= 0 ? destination : nearest(points);
      cancel();
      origin = from;
      desired = points[origin];
      feed.style.scrollSnapType = "none";
      lastFrame = now;
      if (!reduce.matches) frame = requestAnimationFrame(follow);
    }
    const lower = points[Math.max(0, origin-1)];
    const upper = points[Math.min(points.length-1, origin+1)];
    desired = Math.max(lower, Math.min(upper, desired + dy));
    if (reduce.matches) feed.scrollTop = desired;
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      const distance = desired - points[origin];
      const neighbor = distance > 0 ? upper : lower;
      const threshold = Math.min(36, Math.abs(neighbor - points[origin]) * .25);
      committed = performance.now();
      settle(Math.abs(distance) >= threshold ? origin + Math.sign(distance) : origin);
    }, 90);
  };
  feed.addEventListener("wheel",wheel,{passive:false});
  feed.addEventListener("touchstart", touchStart, {passive:true});
  feed.addEventListener("touchmove", drag, {passive:false});
  feed.addEventListener("touchend", release, {passive:true});
  feed.addEventListener("touchcancel", reset);
  feed.addEventListener("keydown",keys);
  return {step, top: () => settle(0,true), destroy() {
    reset();
    feed.removeEventListener("wheel",wheel);
    feed.removeEventListener("touchstart", touchStart);
    feed.removeEventListener("touchmove", drag);
    feed.removeEventListener("touchend", release);
    feed.removeEventListener("touchcancel", reset);
    feed.removeEventListener("keydown",keys);
  }};
}

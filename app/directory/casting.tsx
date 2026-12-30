import { useEffect, useRef } from "react";
import { castingPhoto, prints, printPath } from "./contents";
import { ShirtTitle } from "./shirt-title";
import s from "./casting.module.css";

export function Casting() {
  const band = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = band.current!;
    const pairs = [...strip.querySelectorAll<HTMLElement>("[data-take]")];
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let timer = 0;
    let active = pairs.length - 1;
    const advance = () => {
      for (let step = 1; step < pairs.length; step++) {
        const next = (active + step) % pairs.length;
        const loaded = [...pairs[next].querySelectorAll("img")].every(img => img.complete && img.naturalWidth);
        if (!loaded) continue;
        pairs[active].removeAttribute("data-current");
        pairs[next].setAttribute("data-current", "");
        active = next;
        break;
      }
    };
    const start = () => {
      clearInterval(timer);
      if (!document.hidden) timer = window.setInterval(advance, reduce.matches ? 3600 : 180);
    };
    start();
    document.addEventListener("visibilitychange", start);
    window.addEventListener("pageshow", start);
    reduce.addEventListener("change", start);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", start);
      window.removeEventListener("pageshow", start);
      reduce.removeEventListener("change", start);
    };
  }, []);
  return <section className={s.casting} aria-labelledby="section">
    <div className={s.board}>
      <div className={s.band} ref={band} aria-hidden="true">
        {prints.map((item, i) => <span className={s.split} data-current={i === prints.length - 1 ? "" : undefined} data-take={item.id} key={item.id}>
          <span><img src={castingPhoto(item.id)} draggable={false} alt="" /></span>
          <span><img src={castingPhoto(item.id)} draggable={false} alt="" /></span>
        </span>)}
      </div>
      <ol className={s.roll}>
        {prints.map(item => <li key={item.id}>
          <a href={printPath(item.slug)} aria-label={item.name} data-take={item.id}>
            <figure>
              <img src={castingPhoto(item.id)} fetchPriority="high" alt={item.casting} draggable={false}/>
              <ShirtTitle item={item} />
            </figure>
          </a>
        </li>)}
      </ol>
    </div>
  </section>;
}

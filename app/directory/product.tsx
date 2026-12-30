import { useEffect, useRef } from "react";
import { castingPhoto, prints, printPath } from "./contents";
import s from "./product.module.css";

export function Product({index}: {index:number}) {
  const item = prints[index];
  const before = prints[(index + prints.length - 1) % prints.length];
  const after = prints[(index + 1) % prints.length];
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {panel.current?.focus({preventScroll:true});}, []);
  return <article className={s.product} aria-labelledby="product-name" ref={panel} tabIndex={-1}>
    <figure className={s.screen}>
      <img src={castingPhoto(item.id)} alt={"Scatto generato con SD 1.5. " + item.casting}
        width={index === 0 ? 448 : 384} height={index === 0 ? 576 : 512}
        fetchPriority="high" draggable={false} />
    </figure>
    <div className={s.details}>
      <h1 id="product-name" lang="en" data-number={item.id}>{item.name}</h1>
      <div className={s.legend}>
        <p><b>taglio:</b> {item.cut}</p>
        <p><b>stampa_{item.id}:</b> serigrafia interna / {item.ink} / {item.width} cm</p>
      </div>
    </div>
    <figure className={s.worn}>
      <img src={`/media/shop/indossate/${item.id}.webp`} alt={`Prova di stampa di ${item.name}. ${item.worn}`}
        width={item.wornSize[0]} height={item.wornSize[1]} decoding="async" draggable={false} />
    </figure>
    <nav className={s.sequence} aria-label="Altre maglie">
      <a href={printPath(before.slug)} aria-label={`Precedente, ${before.name}`}>← [{before.id}]</a>
      <a href={printPath(after.slug)} aria-label={`Successiva, ${after.name}`}>[{after.id}] →</a>
    </nav>
  </article>;
}

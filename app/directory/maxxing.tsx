import { useEffect, useRef, useState } from "react";
import s from "./maxxing.module.css";

const path = "/media/maxxing/";

const editions = [
  ["09-spleen-aholic-acid-preview.png", "Spleen Aholic", 1800, 725],
  ["spleen-poster-sd15-v3-subtitle.jpg", "Spleen. The right to remain unproductive", 1944, 809],
  ["algorithmic-resistance-v11-abstract-1920.png", "Algorithmic Resistance", 1920, 800],
] as const;

function Picture({index}: {index: number}) {
  const [file, alt, width, height] = editions[index];
  return <img src={path + file} alt={alt} width={width} height={height} />;
}

export function Maxxing() {
  const lightbox = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(0);
  const close = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    close.current?.focus({preventScroll: true});
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && !lightbox.current?.open) close.current?.click();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  function open(index: number) {
    setActive(index);
    lightbox.current?.showModal();
  }
  function next(step: number) {
    setActive(i => (i + step + editions.length) % editions.length);
  }
  return <section className={s.archive} aria-label="I Love Maxxing" tabIndex={0}>
    <header>
      <b>gagarin</b>
      <h1 lang="en">i love maxxing</h1>
      <span aria-hidden="true">{"ga".repeat(200)}</span>
      <a ref={close} href="/directory/" data-close="">chiudi</a>
    </header>
    <div className={s.tape} lang="en">
      {editions.map(([file], index) =>
        <button key={file} type="button" onClick={() => open(index)} className={s.poster} title="Ingrandisci">
          <Picture index={index} />
        </button>
      )}
    </div>
    <dialog ref={lightbox} onKeyDown={e => {
      if (e.key === "ArrowRight") next(1);
      if (e.key === "ArrowLeft") next(-1);
    }} className={s.large} aria-label="Poster di I Love Maxxing">
      <button onClick={() => lightbox.current?.close()} aria-label="Torna ai banner"><Picture index={active} /></button>
      <nav aria-label="Altri poster">
        <button onClick={() => next(-1)} aria-label="Precedente">←</button>
        <button onClick={() => lightbox.current?.close()}>chiudi</button>
        <button onClick={() => next(1)} aria-label="Successivo">→</button>
      </nav>
    </dialog>
  </section>;
}

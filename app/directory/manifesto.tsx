import type { Ref } from "react";
import s from "./manifesto.module.css";

// Full text of the studio's Manifesto-integrale, with the original wording.
export function ManifestoText({ref}: {ref: Ref<HTMLElement>}) {
  return <article className={s.page} ref={ref} tabIndex={-1} aria-labelledby="section">
    <div>
      <h1 id="section">manifesto</h1>
      <p>La città ci sembra inesplorata.
        Conosciamo ben poco, non ci spingiamo fuori casa, a casa siamo al sicuro.
        Non sappiamo come si fanno le cose fuori da qui.
        Abbiamo imparato da soli, sentivamo che andavano fatte così.
        Loro? Sono come me.
        Io vedo tutto nello stesso modo.{" "}
        <em>Siamo selvaggi, ma ci vogliamo bene.</em> Ci piace la violenza perché siamo selvaggi… però ci vogliamo bene.
        Ci rispettiamo, ci si rispetta così.
        Ogni tanto ci divertiamo.
        Non so come le cose vengono fatte, semplicemente penso che si facciano così.
        Forse siamo stati abbandonati, e poi ci ricicliamo da soli? Ricicliamo tutto, tutto può stare insieme, tutto si può assemblare.{" "}
        <em>La città non ha voci.</em> Non mi farebbero comunque del bene, abbiamo la musica però.
        Ci piace la musica suonata, la musica sporca, come noi, no? È musica proveniente dai sogni, ascoltiamo delle frequenze quando dormiamo, lo sapevi? La città butta un sacco di cose.
        La città pensa di potenziarsi.
        Alla fine si parla di potenziamento, innovazione è anche potenziamento.
        Noi ci potenziamo come se aspettassimo una guerra.{" "}
        <em>Sopravvivenza.
        Sopravviviamo noi?</em> La città ci sembra inesplorata, ma ci divertiamo.
        Cercare di sopravvivere ti diverte.
        Ho semplicemente spostato colui che aveva un compito specifico in un fottuto labirinto.
        Ma c’è qualcosa, nel labirinto.
        Dovresti avere un’opportunità per capire cosa sai fare nel labirinto.
        Tutto quello che viene creato risponde a un bisogno specifico.
        Non mi importa nulla di quel bisogno.
        Se tolgo il bisogno dell’oggetto all’oggetto, egli stesso diventa pura visione, no? Potrebbe essere estetico, inutile anche.
        Pertanto, quell’oggetto è colui che aveva un compito specifico, ma si è ritrovato in un fottuto labirinto.{" "}
        <em>Nel fottuto labirinto c’è qualcosa.</em> Diventi inutile, sì, pura estetica.
        Ma sei solo e sempre un fottuto oggetto.
        C’è qualcuno che ti ha buttato, forse per lui eri diventato inutile, forse non soddisfavi più le sue esigenze? Eri diventato brutto? Obsoleto? Potrebbe essere tutto ma nonostante ciò tutto questo è infimo.
        È come se tu fossi un virus… tipo un male da estirpare, come se tu avessi un demone dentro.
        La nostra fortuna è che contaminiamo, effettivamente siamo proprio come un virus.
        Nessuno si accorge che le radici stanno diventando più solide del tronco.
        Viscidi, sì.
        Ma la città ci sembra inesplorata.
        E noi siamo le radici di un qualcosa che non abbiamo mai visto.
        È vero.{" "}
        <em>Le radici non vedono mai il tronco.</em> A meno che non vedano il sole.
        La città è davvero inesplorata? Noi qui stiamo bene però, forse mi sono perso anch’io in quel fottuto labirinto.</p>
    </div>
  </article>;
}

# Studio Gagarin

[Prologo](https://dacuj.github.io/studio-gagarin/) · [Blank generation](https://dacuj.github.io/studio-gagarin/directory/) · [Shop](https://dacuj.github.io/studio-gagarin/shop/)

Edizione GitHub Pages del sito Studio Gagarin. Il film di apertura contiene rapidi cambi di luce e colore. Il collegamento a Blank generation apre direttamente le conversazioni.

## Sviluppo

Con Node.js 22.13 o successivo, esegui `npm ci` e poi `npm run dev`. Per testi, crediti degli scatti e dati delle serigrafie vedi [i contenuti](app/directory/contents.ts) e [le note fotografiche](FOTOGRAFIE.md).

## Pubblicazione

Ogni aggiornamento di `main` avvia il controllo TypeScript, la compilazione e la verifica dei percorsi. GitHub Actions pubblica il contenuto di `dist/client` su GitHub Pages.

Per provare l'esportazione sul computer, esegui `npm test` e poi `npm run preview`. Apri [l'anteprima locale](http://127.0.0.1:4191/studio-gagarin/). Il percorso predefinito è `/studio-gagarin`. Per esportare alla radice di un dominio usa `PAGES_BASE_PATH='' npm test`.

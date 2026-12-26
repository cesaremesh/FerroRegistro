# FerroRegistro per Android

L'app è la stessa pagina della PWA (index.html nella radice del repo, generata da sorgente/) impacchettata con Capacitor.
La logica JS resta una sola: chi modifica la PWA aggiorna anche l'app. In più, solo nell'app, `nativo.js`:
- avvisi con suono e vibrazione anche a schermo spento: fine servizio massima (30' prima e all'ora), deadline dei treni (15' prima e all'ora), 6 ore di lavoro continuativo (30' prima e all'ora). Li calcola la pagina stessa (`limiti()`, `deadline()`, `continuo()`);
- copia di sicurezza giornaliera di tutto l'archivio in Documenti/FerroRegistro (si tiene 31 giorni, resta anche se si disinstalla l'app; si ripristina con Importa file);
- Esporta dati apre la condivisione di Android;
- "Apri con" e "Condividi" di Android: un file .json aperto con FerroRegistro si importa dopo una conferma (`FileApertoPlugin.java` lo legge, `frImporta()` della pagina lo importa);
- avviso quando in Releases c'è una versione più nuova.

## Internet (25/12)
L'app non usa internet. La versione Play Store non ha nemmeno il permesso (lo toglie `aab.yml`, che controlla anche il manifest finale). L'APK installato a mano lo ha solo per l'avviso della versione nuova: le regole scritte da `prepara_web.mjs` nella pagina (Content-Security-Policy) permettono solo api.github.com. Non aggiungere altri indirizzi. `senza-internet.yml` prova su un telefono Android simulato che l'app senza permesso si apra e carichi la mappa.

## Come si costruisce
Lo fa GitHub da solo (`.github/workflows/apk.yml`) ad ogni push su main che tocca la pagina o questa cartella: nuova versione in
[Releases](https://github.com/cesaremesh/FerroRegistro/releases/latest), scaricabile da
https://github.com/cesaremesh/FerroRegistro/releases/latest/download/FerroRegistro.apk

La firma usa due segreti del repository (Settings > Secrets and variables > Actions): `EHIRAIL_CHIAVE` (la chiave, in base64) e
`EHIRAIL_CHIAVE_PASSWORD`. La chiave non va mai cambiata né persa: con una chiave diversa Android rifiuta l'aggiornamento.

In locale (serve Node 24 e l'Android SDK): `npm ci && node prepara_web.mjs && npx cap sync android && cd android && ./gradlew assembleRelease`.
Icone: `python3 risorse/crea_icone.py` (da risorse/icona_base.png, la stessa della PWA).

## GPS per le previsioni (25/12)
- Regola: il GPS serve solo alle previsioni di arrivo e partenza. La posizione non si salva e non esce mai dal telefono; `navigator.geolocation` nell'app è chiuso.
- `PosizioneService` (servizio in primo piano, tipo `location`) legge il GPS ogni 5 secondi solo con un treno in corso; `PosizionePlugin` passa i punti alla pagina (`nativo.js`, punto 6). Notifica fissa con *Spegni*. Niente `ACCESS_BACKGROUND_LOCATION`.
- Prova su un Android simulato: `prova_gps.mjs`, workflow *Prova GPS Android*.
- Play Store: prima di caricare il prossimo AAB serve la dichiarazione del servizio in primo piano di tipo posizione, con un video (https://support.google.com/googleplay/android-developer/answer/13392821), e la sezione Sicurezza dei dati.

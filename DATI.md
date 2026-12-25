# Formato dei dati di FerroRegistro

Dal 20/12/2026 il formato dei dati salvati sul telefono è **stabile**: gli aggiornamenti dell'app non devono mai far perdere i dati di chi la usa.
Il codice che applica queste regole è il blocco "FORMATO DATI STABILE" in testa allo script di `index.html` (`FD_SCHEMA`, `FD_MIGRA`).

## Regole (valgono per ogni modifica futura)
1. **Solo aggiunte.** Si possono aggiungere chiavi e campi facoltativi, con un valore di base quando mancano. Mai rinominare o togliere una chiave o un campo, mai cambiarne unità o significato.
2. **Campi sconosciuti conservati.** Chi legge e riscrive un dato tiene anche i campi che non conosce (`fdConserva`).
3. **Migrazioni.** Se un cambiamento serve davvero: nuova funzione in `FD_MIGRA` (da N a N+1), che deve poter girare più volte senza danni, e `FD_SCHEMA` sale di 1. Prima di cambiare una chiave la migrazione ne salva il valore vecchio in `turno.prima.<N+1>.<chiave>`. Aggiungere in `test/dati/` un file `vN.json` con dati di esempio della versione N.
4. **Dati illeggibili.** Mai sovrascritti senza copia: all'avvio finiscono in `turno.danneggiato.<chiave>.<ora>`.
5. **Indirizzo e id fissi.** I dati sono legati all'indirizzo del sito (`https://cesaremesh.github.io/FerroRegistro/`) e all'id dell'app Android (`it.ferroregistro.app`): non cambiarli mai.
6. **Prova automatica.** Il workflow *Prova formato dati* (`test/dati/prova.mjs`) carica i dati di ogni versione vecchia nell'app nuova, prova Esporta tutto + Importa su un telefono vuoto e un dato illeggibile. Se qualcosa si perde la PR non va unita.

## Chiavi (localStorage, tutte con prefisso `turno.`)
| Chiave | Contenuto |
|---|---|
| `turno.schema` | versione dei dati (testo, oggi `2`) |
| `turno.v2.<aaaa-mm-gg>[~2]` | turno effettivo del giorno (`~2` = 2° turno): `{id, data, seq:[attività], chiuso, aggiornato, rif?, note?}`. `aggiornato` = ora UTC dell'ultima modifica fatta dall'utente (dal 23/12 è quella giusta anche sul telefono; un turno solo ripreso dal programmato non ce l'ha). Assenza (`ferie`, `ferieap` = ferie dell'anno precedente dal 25/12, `mutua`, `permesso`, `festivo` = recupero festivo): `{id, data, seq:[], svuotato:true, assenza, aggiornato}`; dal 23/12 il turno sotto si cancella (programmato, effettivo e 2° turno), `primaAssenza` resta solo nelle assenze segnate prima. Attività: `{u, tipo, treno, loco, da, a, via?, aria?, daRif?, aRif?, manRif?, std?, p_ini, p_fine, dur, inizio, fine, fermo, fermoDa, eventi, note, stato: prog/corso/fatta, cop?, ctl?}` |
| `turno.prog.<aaaa-mm-gg>[~2]` | turno programmato importato o inserito: `{data, codice, mec, fascia, inizio, fine, attivita:[{tipo, nome, inizio, fine, durata, da, a, treno?}], esempio?}` |
| `turno.impostazioni` | normativa (sezione, ruolo, impresa, limiti, moduli di equipaggio, `giorni`, `aggiornato`) |
| `turno.indennita` | retributiva e accordo (importi, `accordo`, `festivi`, `aggiornato`); `accordo` = nome, letto con `accNome` (24/12: l'accordo pronto si chiama `Ossola`, i nomi di prima si convertono da soli) |
| `turno.rfr` | coppie di giorni con RFR `[[da, a]]` |
| `turno.riposi`, `turno.escludiRiposi` | caselle dei riposi nel Mese (testo) |
| `turno.appunti` | turno copiato (Copia/Incolla) |
| `turno.esempio` | giorni del mese di esempio |
| `turno.mercato` | FerroMercato `{nome, rich, off, nuove}` |
| `turno.notifiche` | `{inizio, anticipo, aperto, copia}` |
| `turno.messaggi` | (nuovo, 22/12) messaggi WhatsApp per i treni `{auto, nome, contatti:[{id, nome, num}], ultimo?}`: `auto` = il messaggio si apre da solo a partenza e arrivo (base `false`), `nome` = macchinista (si scrive nel Profilo), `num` con prefisso internazionale (`+39…`), `ultimo` = id dell'ultimo contatto usato. Dati personali: escono solo con *Tutti i dati* e con la copia giornaliera, mai con l'accordo o con le spunte |
| `turno.cassaforte` | (nuovo, 23/12) turni tenuti da parte, vedi sotto |
| `turno.sonno` | (nuovo, 24/12) scheda Sonno, vedi sotto |
| `turno.base`, `turno.traccia.<codice>` | (nuovo, 24/12) dati base dell'impresa e percorsi dei turni svolti, vedi sotto |
| `turno.periodi` | (nuovo, 24/12) norme e importi con la data, vedi sotto |
| `turno.ferie` | (nuovo, 25/12) ferie personali, anno per anno, vedi sotto |
| `turno.tempi` | (nuovo, 25/12) tempi medi dei tratti tra due stazioni, vedi sotto |
| `turno.previsioni` | (nuovo, 25/12) `1` = previsioni col GPS attivate (testo; senza: spente) |
| `turno.mappa.imp` | impostazioni mappa, vedi sotto |
| `turno.mappa.luoghi` | località scritte nei turni → stazione scelta a mano |
| `turno.mappa.vista` | caselle della Mappa (`lin, iso, con, man, cam, spo, poi`; Mappa turno: `ora, pre, tiso`) |
| `turno.benv`, `turno.guida`, `turno.suggerimenti`, `turno.tortaU`, `turno.pdfVerso`, `turno.copiaDa`, `turno.ultimaCopia`, `turno.chiestoEsatto`, `turno.tastoSonno` (25/12: `mercato` = il tasto Sonno della barra è il carrello di FerroMercato) | stato dell'interfaccia (testo) |
| `turno.prima.*`, `turno.danneggiato.*` | copie di sicurezza (migrazioni, dati illeggibili) |

## Mappa (`turno.mappa.imp`)
- `base` nome della base operativa; `raggio` km di rete; `pref` nomi delle località preferite; `loco` tipi di locomotiva; `sigle` (nuovo) `{"<località>": "DO2"}`.
- `poi` punti aggiunti a mano: `{id, nome, t, lat, lon, x, y, num?, loc?}`. `loc` = località a cui appartiene il punto (nome di una stazione o località; senza: la preferita entro 3 km, altrimenti la stazione più vicina). `id` fisso (`p…`), `lat`/`lon` in gradi (6 decimali), `x`/`y` Mercatore in metri (come la mappa). Tipi `t`: 5 fascio, 6 ufficio, 7 deposito locomotive, 8 località, 9 segnale basso (`num` = numero del segnale).
- `linee` linee preferite: `{id, da, a, via:[nomi], col, naz, ult, vn?, prest:[{loco:[…], t}], prestR?, tr?, tempi?, tempiR?, daRif?, aRif?, unita?}`. Una linea vale nei due sensi (schema 2): `prest` = prestazioni (in Svizzera peso norma) da → a, `prestR` = da a → da; se un senso non ha prestazioni vale `{loco:["Tutte"], t:2500}`. `tr` = tratto a cui vale la prestazione `{da, a, daRif?, aRif?}` (senza: tutta la linea). `tempi`/`tempiR` = ultimi 5 tempi di percorrenza della linea intera per senso `[{d:"aaaa-mm-gg", min, k, fuori?}]` (`k` = giorno#attività, per non contare due volte un viaggio). `fuori: true` (nuovo, 22/12) = viaggio lontano più del 25% dalla media, dal quinto viaggio in poi: resta salvato ma non conta; si tengono fino a 5 viaggi che contano e 5 fuori media per senso. `unita` = id della linea in cui è stata fusa (vecchio senso opposto, conservato ma non più mostrato).
- Nomi: `nome` si salva solo se scritto dall'utente; senza, l'app mostra "origine → destinazione" (segue i punti se cambiano).
- `manovre` instradamenti di manovra: `{id, nome?, da, a, via:[nomi], col, aria?, daRif?, aRif?, locDa?, locA?}`. `nome` = nome scelto dall'utente (senza: "da → a"). `locDa`/`locA` = località di partenza e di arrivo (possono essere diverse; senza: come per `poi.loc`). Vale anche per `camminamenti` e `spostamenti`.
- `camminamenti`: `{id, nome?, da, a, via?, col, min?, daRif?, aRif?, locDa?, locA?}`. Tra le tappe (`via`) in linea retta.
- `spostamenti` (auto, traghetto, autozug; per ora in linea d'aria): `{id, nome?, da, a, via?, col, mezzo: auto/traghetto/autozug, min?, daRif?, aRif?, locDa?, locA?}`. `min` = durata in minuti, niente km. Tra le tappe (`via`) in linea retta. Ogni spostamento vale nei due sensi (22/12): si salva una volta sola, da → a.
- `manovre`, `camminamenti`, `spostamenti`: `nome` = nome scelto dall'utente; `min` = durata standard in minuti: scegliendolo in un'attività del turno va nella durata prevista (se vuota o quella di base).
- `binari` (nuovo, 21/12) binari aggiunti nell'editor della mappa, dove mancano nei dati OpenStreetMap: `{id, pts:[[lat, lon], ...], el?}`. `id` fisso (`b…`); il primo e l'ultimo punto stanno su un binario, una stazione o un punto; `el: true` = elettrificato. L'app li collega al binario più vicino (entro 300 m) e li usa nei percorsi; i dati OSM non cambiano.
- Attività `aria: true`: la tratta va in linea d'aria perché chiesto a mano (solo se sui binari non c'è un percorso).
- Attività del turno con Da/A su un punto dell'utente: `daRif`/`aRif` `{id, lat, lon}` (stesse regole dei riferimenti qui sotto). Attività Manovra, Camminamento, Spostamento o Guida auto con un elemento salvato scelto: `manRif` `{id}` (id della manovra, del camminamento o dello spostamento; vale finché Da e A sono i suoi). Per uno spostamento usato al contrario `{id, inv: true}` (nuovo, 22/12): Da e A scambiati, tappe rovesciate, stessa durata. Se il percorso si ridisegna solo per quel turno, `manRif` si toglie, tappe e linea d'aria vanno nell'attività (`via`, `aria`) e resta `std` (nuovo) = nome dell'elemento da cui veniva, solo come promemoria: l'elemento salvato non cambia.
- Un punto eliminato non viene sostituito da solo: se `daRif.id`/`aRif.id` non esiste più, il percorso resta "da sistemare" finché non si sceglie un altro punto.
- Attività Treno o Scorta che segue una linea preferita: `lin` `{id, k}` (nuovo, 24/12, facoltativo). `id` = id delle linee percorse uniti da `+`, `k` = i loro percorsi uniti da `|`; basta che uno dei due corrisponda ancora. La scrive l'utente toccando la linea (se quelle possibili sono più di una) oppure l'app quando il treno parte. Vince solo se l'attività non ha `via` (percorso a mano) né `aria`. Un'attività finita senza `lin` ha il percorso più corto, come prima. Se `lin` c'è, entra nella firma `f` della copia `cop`.
- Attività aggiunta durante il turno (tasto Pausa o Fuori programma): `fp: true` (nuovo, 24/12, facoltativo). Con Indietro queste spariscono, le altre tornano programmate. Senza `fp` vale come prima: senza `p_ini` e con `note` che comincia con "fuori programma". Il tasto Pausa scrive un'attività di tipo Attesa.
- Riferimenti a un punto (`daRif`, `aRif`, e in futuro i passaggi): `{id?, lat, lon}`. Si risolvono in quest'ordine: `id` del punto, nome, punto più vicino alle coordinate. Così rinominare un punto o un cambio di nome nei dati OpenStreetMap non rompe linee, manovre e camminamenti.

## Dati base dell'impresa (`turno.base`, `turno.traccia.*`, 24/12)
Punti, linee, manovre, camminamenti, spostamenti, binari aggiunti e sigle uguali per tutti, con un file numerato mandato da chi cura la base. Solo aggiunte: lo schema resta 2.
- `turno.base` `{versione:1, id, nome, v, data, el, prec, spente, cura?}`: `id` fisso della base (`b…`), `nome` dell'impresa (25/12: se nelle impostazioni c'è `impresa`, vale quella), `v` numero di versione, `data` UTC. `el` = voci della base com'erano nel file `{poi, linee, manovre, camminamenti, spostamenti, binari, sigle}`; `prec` = versione di prima `{v, data, el}` o `null`; `spente` = versioni dell'utente sostituite dalla base `[{k, el, quando}]` (al massimo 60); `cura` solo sul telefono di chi la cura: `{fuori:[id tenuti per sé], proposte:[{id, da, data, el}]}`.
- Le voci in uso restano in `turno.mappa.imp`: sono della base quelle con un `id` presente in `turno.base.el`, le altre sono dell'utente e nessun aggiornamento le toglie. `linee[].med`/`medR` = tempo medio in minuti arrivato con la base, usato finché non ci sono 5 viaggi propri.
- **Copia nei turni svolti**: attività `cop` = `{f, l:[località Da, località A], t?, manca?}`. `f` = firma dei campi dell'attività: se l'attività cambia la copia non vale più e si rifà. `t` = tratta com'era: `{da, al, A, B, V?, km, p, retta?, col?, ist?, no?}` con `A`/`B`/`V` = `[nome, x, y, tipo, id del punto o 0, 1 se certa]`, `p` = codice del percorso, `ist` = nome della manovra, del camminamento o dello spostamento. `manca: 1` = non trovata sulla mappa, si riprova. La copia si scrive da sola nei giorni passati e nei turni finiti; prima di cambiare la base anche nel turno in corso. Mappa turno, km, Analisi e tempi leggono la copia. `aggiornato` non cambia.
- `turno.traccia.<codice>` = punti di un percorso, una volta sola: `[x, y, dx, dy, …]` in decimetri Mercatore (il primo punto, poi le differenze).
- Turni da fare: con una base nuova seguono nomi, punti e percorsi, mai orari e durate. Se una voce è stata tolta l'attività tiene il percorso di prima e ha `ctl` = `{nome, ok?}` (*Da controllare*; `ok: 1` = salvata così com'è dall'utente).
- Prima di cambiare la base i valori vecchi vanno in `turno.prima.base.*` (resta l'ultima copia) e, su Android, tutto l'archivio in Documenti/FerroRegistro/ferroregistro_prima_della_base.json. Se qualcosa non va non cambia niente.

## Norme e importi con la data (`turno.periodi`, 24/12)
`{versione:1, periodi:[{dal, imp, inds}], corretto?}`. Solo un'aggiunta: lo schema resta 2. Ogni turno usa i valori in vigore il giorno in cui inizia; per il riposo tra due turni conta il giorno del secondo; i limiti dell'anno sono quelli al 31/12.
- Chiave assente = un solo periodo, quello di `turno.impostazioni` e `turno.indennita`. Le due chiavi restano e contengono sempre i valori in vigore **oggi**.
- `dal` = primo giorno (`aaaa-mm-gg`), `""` per il primo periodo (dall'inizio); in ordine, senza doppi. `imp` e `inds` = valori interi, stessa forma di `turno.impostazioni` e `turno.indennita`. `imp.impresa` è uguale in tutti i periodi.
- Un cambio vale in avanti (da oggi, o da domani se il turno di oggi è iniziato). Il passato cambia solo se la persona lo sceglie: allora `corretto` = `{quando, fino, prima:[periodi di prima], mesi:[["aaaa-mm", [€ prima, segnalazioni prima], [€ dopo, segnalazioni dopo]]]}` permette di rimettere i giorni prima di `fino` com'erano. Resta l'ultima correzione.
- Nella base dell'impresa: `norme` = `{periodi:[{dal, imp, inds}]}` (nel file e in `turno.base.el`), **senza** `inds.retribMensile`, `impresa` e date di modifica. Chi aggiorna tiene la sua retribuzione, il suo ruolo (con i suoi moduli) e i permessi che aveva corretto. Le ferie non ci sono (25/12, vedi `turno.ferie`). Se una versione cambia valori di prima di oggi, ogni collega vede la differenza e decide.
- *Tutti i dati*: su un telefono senza turni passati arrivano tutti i periodi; altrimenti i valori più recenti del file valgono da adesso in poi.

## Ferie (`turno.ferie`, 25/12)
`{versione:1, anni:{"<aaaa>":{giorni?, ap?, aggiornato}}}`. Solo un'aggiunta: lo schema resta 2. Dato personale: esce solo con *Tutti i dati* e con la copia giornaliera (dentro `altri`), mai con i Dati base o con le spunte.
- `giorni` = ferie spettanti in quell'anno (anche mezze giornate); senza: 20, il minimo del CCNL (art. 30). `ap` = residuo dell'anno prima, per i giorni `ferieap`; senza: spettanti meno giorni `ferie` dell'anno prima, se di quell'anno c'è qualcosa, altrimenti 0.
- Al primo avvio `impostazioni.ferieAnno` diverso da 20 passa negli anni con giorni salvati e in quello in corso, tranne se era arrivato con la base di un'altra persona. `ferieAnno` resta nei dati ma non si usa più.
- Importa: si aggiungono solo gli anni e i campi che sul telefono mancano.

## Tempi dei tratti (`turno.tempi`, 25/12)
Fatto di tabelle, così un domani entra in un database senza conversioni: una riga per elemento, un valore per campo, codici stabili. Le tabelle SQL sono in `test/dati/tempi.sql` e la prova `test/dati/gps.mjs` le riempie davvero. Solo un'aggiunta: lo schema resta 2.
`{versione:1, io, stazioni, tratti, viaggi, revisioni, medie}`. `io` = codice casuale di questo telefono (`t…`).
- `stazioni` `{id, nome, lat, lon}`: `id` uguale su tutti i telefoni = riquadro di un grado della mappa + nome in minuscolo, senza accenti, con `-` al posto degli altri caratteri (`8_45.arona`); per un punto dell'utente è il suo `id` (`p…`). `lat`/`lon` = coordinate della stazione **prese dalla mappa**, mai dal GPS. Se la mappa cambia un nome, quello vecchio deve restare tra gli alias della stazione.
- `tratti` `{id, da, a}`: `da` e `a` = id delle stazioni, `id` = `da>a`. Un tratto per senso.
- `viaggi` `{id, tratto, fascia, mese, minuti, minuti_soste, contato}`: `fascia` = `punta` (6-9 e 16:30-19:30 da lunedì a venerdì non festivi), `notte` (22-6) o `giorno`, all'ingresso nel tratto; `mese` `aaaa-mm`; `minuti` senza le soste oltre 2 minuti, `minuti_soste` con; `contato: false` = oltre il 25% dalla media, non entra nella media. Al massimo 20 contati e 5 esclusi per tratto e fascia. **Restano su questo telefono**: nei file e nelle copie diventano `medie`.
- `revisioni` `{tratto, fascia, rev}`: quanti viaggi registrati finora; dice quale media è più recente.
- `medie` `{fonte, tratto, fascia, minuti, minuti_lento, viaggi, mese, rev}`: medie dei colleghi, una riga per `fonte` + `tratto` + `fascia`. `minuti_lento` = tempo superato 1 volta su 10, soste comprese (`null` sotto i 5 viaggi). Un file ricevuto sostituisce una riga solo se `rev` è maggiore.
- Apposta senza data e ora di modifica, e con `id` che non le contengono (non usare `fdId`): dai tempi non si deve poter risalire a quando un treno era dove. Mai aggiungere posizione, data, ora, numero del treno o nome.

## Cassaforte (`turno.cassaforte`, 23/12)
`{versione:1, posti:[…]}`, al massimo 5 turni non eliminati. Non sono giorni: nessun conteggio (ore, indennità, notti, riposi) li legge.
- Turno: `{id, nome, data, fuso, posto, creato, aggiornato, s, p}`. `id` fisso (`c…`); `posto` 0-4 = carta del mazzo in cui sta (se manca o è doppio, il primo libero); `nome` vuoto = "Turno di <giorno>"; `data` `aaaa-mm-gg`; `creato`/`aggiornato` in UTC (`…Z`), `aggiornato` cambia a ogni modifica; `s` = turno come in `turno.v2.<giorno>`, `p` = programmato come in `turno.prog.<giorno>` (o `null`); `fuso` (`Europe/Rome`) = fuso degli orari senza `Z` dentro `p` e `s`.
- Turno eliminato: resta `{id, eliminato, aggiornato}` (UTC), così un'altra copia dei dati non lo fa tornare.
- Esce con *Tutti i dati* e con la copia giornaliera (dentro `altri`), non con le spunte.

## Sonno (`turno.sonno`, 24/12)
`{versione:1, dal, bisogno, abituali:[…], notti:{…}}`. Manca finché l'utente non preme *Inizia* nella scheda Sonno. Dati personali: escono solo con *Tutti i dati* e con la copia giornaliera (dentro `altri`), mai con le spunte.
- `dal` = da quando si tiene il conto (UTC); `bisogno` = minuti di sonno al giorno (base 495).
- `abituali`: orari di sempre `{dal, scritto, fascia, letto, sveglia}`, in ordine di tempo. `letto` e `sveglia` in minuti dalla mezzanotte (`letto` negativo = la sera prima, es. `-60` = 23:00); `fascia` = minuti di rispetto, uguali prima e dopo il turno. Per ogni notte vale l'ultima voce con `dal` prima della fine di quelle ore libere: cambiando gli orari le notti passate restano com'erano. Le modifiche dello stesso giorno (`scritto`) correggono l'ultima voce.
- `notti`: solo quelle scritte o confermate dall'utente (le altre si ricalcolano dai turni e dagli orari abituali): `"<aaaa-mm-gg>n"` = notte che finisce quel giorno, `"<aaaa-mm-gg>g"` = sonno dopo un turno di notte finito quel giorno, `"<aaaa-mm-gg>T<hh:mm>p"` = ore libere tra due turni senza notte. Valore `{sonni:[{a, b, auto?}], creato, aggiornato}`: `a`/`b` inizio e fine in UTC, `auto: true` = parte ancora compilata dagli orari abituali, `sonni` vuoto = non ha dormito.

## Simulazione (22/12)
La Simulazione (ingranaggio) non scrive mai in `localStorage`: legge i dati veri e tiene le modifiche in `sessionStorage` (`fr.sim`), che sparisce uscendo o chiudendo l'app. In quel periodo niente esportazioni, importazioni, copia giornaliera né notifiche (`window.frSim` in `nativo.js`). `fr.sim` non fa parte del formato dati e non va esportata.

## File esportati
- **Tutti i dati** (`ferroregistro_<data>.json`, e copia giornaliera Android in Documenti/FerroRegistro): `{app:"dashboard-attivita", formato:"ferroregistro", versione:1, schema, esportato, servizi, turni, impostazioni, indennita, rfr, altri}`. `altri` = tutte le altre chiavi `turno.*`, con il testo salvato così com'è. Importa accetta per sempre anche i file vecchi senza `altri`; le chiavi di `altri` si aggiungono solo se sul telefono mancano, mai sovrascritte.
- **Esporta con le spunte** (ingranaggio › Esporta e importa › Scegli cosa esportare): stesso formato di *Tutti i dati* ma solo con le parti scelte (`servizi`/`turni` del periodo, `impostazioni`/`indennita`/`rfr`), senza `altri`, più `mappa` = un file mappa (sotto). Se si sceglie solo la mappa il file è direttamente un file mappa.
- **Accordo** (`accordo_<nome>.json`, `app:"ferroregistro-accordo"`): dal 24/12 l'app non lo crea più (norme e importi passano con la base dell'impresa), ma lo apre ancora con Importa file.
- **Mappa** (`ferroregistro_mappa[_<località>].json`): `{app:"ferroregistro-mappa", schema, esportato, poi, linee, manovre, camminamenti, spostamenti, binari, sigle}` (`binari` con la spunta Binari aggiunti; con una località sola, quelli con un estremo in quella località). `linee[].ult` (ultima percorrenza) non esce mai: è personale. `tempi`/`tempiR` solo con la spunta *Tempi di percorrenza*. Con una località sola: i punti con quella `loc`, i percorsi che hanno lì `locDa` o `locA`, le linee con un estremo lì, più i punti (anche di altre località) usati da quei percorsi.
- **Importa un file mappa**: prima si vede cosa entra, poi si unisce. Niente si cancella; stesso `id` = si prende la versione del file; un punto con lo stesso nome di uno già presente resta quello di prima; per le linee la `ult` resta quella del telefono e i tempi si uniscono (senza doppioni, i 5 più recenti per senso); una linea con lo stesso percorso ma id diverso porta solo i tempi.
- **Dati base** (`ferroregistro_base_v<N>.json`): `{app:"ferroregistro-base", schema, id, nome, v, data, poi, linee, manovre, camminamenti, spostamenti, binari, sigle}`. Non esce mai niente di personale: né turni, né sonno, né contatti, né base operativa, né `ult`, `tempi`, `tempiR`; delle linee solo `med`/`medR`. Aprendolo si vede cosa cambia, poi *Aggiorna*. Una versione più vecchia si rifiuta.
- **Proposta** (`ferroregistro_proposta_<nome>.json`): `{app:"ferroregistro-proposta", schema, id, base, da, data, …voci}`, con `base` = id della base e `da` = nome scritto nel Profilo. La riceve solo chi cura quella base.
- `tracce` `{"<codice>": […]}` in *Esporta con le spunte* e nel turno singolo = percorsi dei turni svolti esportati (in *Tutti i dati* stanno in `altri`).
- **Tempi** (`ferroregistro_tempi.json`, 25/12): `{app:"ferroregistro-tempi", schema, versione:1, stazioni, tratti, medie}`, vedi *Tempi dei tratti*. Gli stessi dati stanno in `tempi` nel file dei Dati base.

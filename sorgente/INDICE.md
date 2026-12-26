# Indice delle parti

`index.html` è generato: si modificano le parti qui sotto, mai la pagina.

1. Cercare nella tabella la parte che serve, oppure `node sorgente/monta.mjs dove NOME` per sapere dove è definita una funzione.
2. Modificare la parte.
3. `node sorgente/monta.mjs`: ricompone `index.html` e aggiorna la versione in `sw.js`. Vanno salvati nel repo insieme alla parte.

Regole:
- Le parti si uniscono in ordine di nome, senza aggiungere niente. Tutto il codice sta nello stesso spazio: una funzione vale in tutte le parti, ma `const` e `let` usati subito vanno dopo la parte che li definisce. Nei colori e nelle misure vince la parte che viene dopo.
- Una parte nuova prende un numero libero e una riga in questa tabella. Se una parte supera circa 40 KB conviene dividerla, tra una funzione e l'altra.
- Un errore indicato a una riga di `index.html`: `node sorgente/monta.mjs riga NUMERO` dice la parte e la riga.
- Conflitti in `index.html` o `sw.js` quando si uniscono due rami: risolvere le parti e ricomporre.
- La prova automatica su GitHub si ferma se `index.html` non corrisponde alle parti.

## Grafica
| Parte | Contenuto |
|---|---|
| `100-testa.html` | apertura della pagina |
| `110-base-turno.css` | variabili di base, Turno, tasti, barra in basso, indennità |
| `115-calendario.css` | calendario del turno (`.cal`) |
| `120-finestre-impostazioni.css` | finestre `dialog.imp`, tabelle delle impostazioni |
| `125-mese-anno.css` | Mese (`.mG`), Anno (`.y…`), riposi, benvenuto |
| `130-settimana.css` | Settimana (`.w…`) |
| `135-sistema-grafico.css` | sistema grafico unico: pittogrammi `.fi`, tasti, riquadri |
| `140-filigrana.css` | solo l'immagine del logo in filigrana, 39 KB su una riga: non aprire |
| `145-ferromercato.css` | FerroMercato (`.fm…`) |
| `150-mappa.css` | Mappa (`.mp…`), messaggio WhatsApp, segnalino |
| `155-simulazione-linee.css` | fascia della Simulazione, linee preferite, opzioni della Mappa |
| `160-scarti-report-cassaforte.css` | scarti in minuti, Report normativa, Cassaforte |
| `165-turno-linea.css` | Turno come linea di metropolitana, isole di tasti, telefono in orizzontale, fine turno, Modifica turno |
| `170-sonno.css` | Sonno (`.sn…`) |
| `175-dati-base-previsioni.css` | Dati base, previsioni, viste di una linea |
| `180-accordi-curatore.css` | accordi in vigore, curatore, proposte |

## Pagina
| Parte | Contenuto |
|---|---|
| `200-corpo.html` | caratteri, icone, apertura del corpo |
| `210-schede-finestre.html` | barra delle schede e tutte le finestre (`dSet`, `dGio`, `dMp`, …) |
| `220-turno-testa-barra.html` | testata, riquadro del turno, barra in basso |
| `230-viste.html` | le viste: `vM` Mese, `vW` Settimana, `vY` Anno, `vT` Turno, `vI` Indennità, `vR` Mappa e le altre |
| `300-apri-script.html` | apertura del primo script |
| `310-apri-script-app.html` | apertura dello script dell'app |
| `900-chiudi.html` | chiusura, service worker |

## Turno e dati
| Parte | Contenuto |
|---|---|
| `305-simulazione-avvio.js` | Simulazione: isola i dati e l'orologio, prima di tutto il resto |
| `315-dati-salvati.js` | formato dei dati, migrazioni (`fd…`), dati pronti per un database (`db…`) |
| `320-tipi-icone.js` | tipi di attività, pittogrammi, funzioni comuni (`$`, `hm`, `mins`, `pad`) |
| `325-turno-stato.js` | turno aperto (`S`), stima, attività nuove, `ricalcola`, `finePrevista` |
| `330-norme-limiti.js` | impostazioni (`IMP`), sezioni, ruoli e moduli del CCNL, `limiti`, `deadline` |
| `335-turno-testa.js` | testata del turno (`renderTesta`), trascinamento, orari, `domino`, `voci` |
| `340-turno-calendario.js` | calendario del turno (`renderCal`), `slitta` |
| `345-turno-linea.js` | linea del turno (`metro`, `fermataDi`), maschera, `renderTurno`, `renderAtt`, `renderGuida` |
| `350-importi-ferie.js` | importi (`INDS`), norme e importi con la data (`per…`), ferie personali (`fer…`) |
| `355-indennita.js` | calcolo (`calcInd`) e vista delle indennità, festivi, 6 ore (`continuo`), `oltreLimiti` |
| `360-turno-comandi.js` | Avanti, Indietro, Fuori programma, `renderTutto`, `salva`, `carica`, campi dell'attività |

## Impostazioni e benvenuto
| Parte | Contenuto |
|---|---|
| `365-impostazioni.js` | pagine delle impostazioni (`set…`, `apriSet`, `salvaSet`) |
| `370-benvenuto-esempio.js` | benvenuto, turni di esempio, suggerimenti |

## Mese, Settimana, Anno
| Parte | Contenuto |
|---|---|
| `375-riposi-controlli.js` | dati dei giorni, riposi, RFR, controlli del CCNL tra più turni (`controlli`) |
| `380-mese.js` | `renderMese`, finestra del giorno (`apriGiorno`), assenze, `torta` |
| `385-mese-spostare.js` | copiare, spostare e scambiare i turni, Annulla, tasto Indietro del telefono |
| `390-settimana.js` | Settimana (`renderSett`) |
| `395-anno.js` | Anno (`renderAnno`), grafici, ferie, scorrimento tra le viste (`swipe`) |
| `400-report.js` | Report normativa (`rep…`, `irr…`) |
| `405-an-av.js` | prefissi `an`, `av` (viste) |
| `410-sonno.js` | Sonno (`sn…`) |
| `415-cassaforte.js` | Cassaforte (`ca…`), trascinamento verso le carte |
| `420-ferromercato.js` | FerroMercato (`mk…`): link, messaggi, scambio |

## Accordi, messaggi, file
| Parte | Contenuto |
|---|---|
| `425-accordi-calcolo.js` | accordi in vigore: condizioni ed effetti su limiti e compensi (`avMot`, `av…`) |
| `430-whatsapp-notifiche.js` | messaggio WhatsApp dei treni (`wa…`), notifiche |
| `435-importa-file.js` | avvio, Importa file, righe del riepilogo |
| `440-esporta-pdf-excel.js` | PDF, Dettagli turno, Excel, Esporta |

## Mappa
| Parte | Contenuto |
|---|---|
| `445-mappa-rete.js` | caricamento della rete, ricerca delle località, percorso più breve, tratte di un giorno |
| `450-mappa-disegno.js` | disegno della Mappa (`mpDisegna`), segnalino |
| `455-mappa-gesti-pagina.js` | gesti, scheda del punto toccato, posizione finta della Simulazione, `renderMappa` |
| `460-linee-percorso.js` | linee preferite attraversate, strada scelta per un treno (`mpLin…`), ridisegna (`mpDis…`) |
| `465-luoghi-minimappa.js` | scelta delle località, Da e A, mappa piccola del Turno (`mpMini`) |
| `470-impostazioni-linee.js` | impostazioni della Mappa, elenco delle linee preferite |
| `475-linee-editor-colori.js` | disegno e colori delle linee preferite, opzioni, ultima percorrenza |
| `480-mappa-turno.js` | Mappa turno: due sensi, prestazioni, tempi, orari, raggio d'azione (`mpTiso…`) |
| `485-mappa-modifica.js` | vista metro, mirino con aggancio, mappa di modifica (`mpEd…`) |
| `490-mappa-esporta-importa.js` | Esporta con le spunte, importa la mappa |
| `495-mappa-binari-editor.js` | maniglie del percorso, binari aggiunti, editor della mappa |
| `500-percorsi-attivita.js` | percorso di una attività, percorsi salvati nei due sensi, sigle, località |
| `505-simulazione-pagina.js` | Simulazione: pagina, fascia, eventi (`sim…`) |
| `510-manovre-spostamenti.js` | elenchi di manovre, camminamenti e spostamenti, unione dei dati, locomotive |

## Dati base, norme, curatore
| Parte | Contenuto |
|---|---|
| `515-dati-base.js` | Dati base: copie nei turni, confronto e applicazione (`ba…`) |
| `520-dati-base-pagina.js` | Dati base: pagina, versioni, proposte (`setBase`) |
| `525-norme-nel-tempo.js` | da quando vale un cambio, valori nel tempo (`per…`), norme nella base (`nor…`) |
| `530-accordi-pagine.js` | accordi in vigore: elenco, scheda, interruttore, richiami |
| `535-curatore.js` | curatore, preparazione di una proposta (`cu…`) |
| `540-curatore-mappa.js` | proposte sulla mappa: confronto prima e dopo |
| `545-curatore-proposte.js` | casella delle proposte, approva e rifiuta |

## Previsioni e linee
| Parte | Contenuto |
|---|---|
| `550-previsioni-tempi.js` | tempi medi dei tratti, stazioni, fasce orarie (`pv…`) |
| `555-tempi-simulati.js` | tempi simulati, peso rimorchiato, tempi da cancellare, S e R |
| `560-previsioni-turno-mappa.js` | posizione durante il treno, riquadro nel Turno, viste, avvisi, file Tempi |
| `565-linea-json.js` | lettura di `mappa/linea.json` (`dl…`). Apre con `{` un blocco che si chiude in `900-chiudi.html` |
| `570-lv.js` | prefisso `lv` |
| `575-ic.js` | prefisso `ic` |
| `580-it.js` | prefisso `it` |

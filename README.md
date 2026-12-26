# FerroRegistro

App web (PWA) per seguire il turno: attività, limiti, indennità. Funziona offline e salva i dati solo sul telefono.

## Codice
`index.html` è generato dalle parti in `sorgente/`: si modificano quelle, poi `node sorgente/monta.mjs`. Cosa c'è in ogni parte: `sorgente/INDICE.md`.

## Mappa ferroviaria
La scheda Mappa usa una rete stilizzata di Italia e Svizzera in `mappa/` (binari di linea, stazioni, fermate, scali; confini e laghi).
Dati © OpenStreetMap contributors, licenza [ODbL](https://www.openstreetmap.org/copyright).
- `mappa/indice.json` e i riquadri `mappa/r/` si rifanno con il workflow *Mappa ferroviaria* (Actions › Run workflow): scarica gli estratti Geofabrik, filtra con osmium, lancia `dati-mappa/costruisci_rete.py` e divide la rete in riquadri da 1 grado con `dati-mappa/riquadri.py` (l'app carica solo quelli intorno alla base operativa).
- `mappa/contorni.json` (terra e laghi, da Overture Maps, anch'essi ODbL) si rifà di rado con `dati-mappa/costruisci_contorni.py`.
- `mappa/linea.json` (velocità massime e pendenze delle linee, per le previsioni): dal registro europeo RINF dell'ERA, licenza EUPL 1.2 (`mappa/LICENZA-EUPL-1.2.txt`), quote Copernicus DEM GLO-30, tracciati © OpenStreetMap contributors. Dettagli in `DATI.md`.

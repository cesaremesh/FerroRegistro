-- Tabelle per i tempi dei tratti: gli stessi nomi e campi di turno.tempi e del file Tempi (prova.mjs le riempie davvero)
CREATE TABLE stazioni (id TEXT PRIMARY KEY, nome TEXT NOT NULL, lat REAL, lon REAL); -- coordinate della stazione sulla mappa, mai del treno
CREATE TABLE tratti (id TEXT PRIMARY KEY, da TEXT NOT NULL REFERENCES stazioni(id), a TEXT NOT NULL REFERENCES stazioni(id), UNIQUE (da, a));
-- viaggi e revisioni solo sul telefono di chi li ha fatti: non escono col file Tempi
CREATE TABLE viaggi (id TEXT PRIMARY KEY, tratto TEXT NOT NULL REFERENCES tratti(id), fascia TEXT NOT NULL CHECK (fascia IN ('punta','giorno','notte')), mese TEXT NOT NULL CHECK (mese LIKE '____-__'), minuti REAL NOT NULL CHECK (minuti > 0), minuti_soste REAL NOT NULL CHECK (minuti_soste >= minuti), contato BOOLEAN NOT NULL);
CREATE TABLE revisioni (tratto TEXT NOT NULL REFERENCES tratti(id), fascia TEXT NOT NULL, rev INTEGER NOT NULL, PRIMARY KEY (tratto, fascia));
CREATE TABLE medie (fonte TEXT NOT NULL, tratto TEXT NOT NULL REFERENCES tratti(id), fascia TEXT NOT NULL CHECK (fascia IN ('punta','giorno','notte')), minuti REAL NOT NULL CHECK (minuti > 0), minuti_lento REAL, viaggi INTEGER NOT NULL CHECK (viaggi > 0), mese TEXT NOT NULL CHECK (mese LIKE '____-__'), rev INTEGER NOT NULL, PRIMARY KEY (fonte, tratto, fascia));
-- (26/12) solo sul telefono: medie cancellate dall'utente, arrivo previsto alla partenza, treno con cui si calcolano i tempi di una linea (turno.tempi.pesi)
CREATE TABLE tolte (fonte TEXT NOT NULL, tratto TEXT NOT NULL, fascia TEXT NOT NULL, rev INTEGER NOT NULL, PRIMARY KEY (fonte, tratto, fascia));
CREATE TABLE previsti (turno TEXT NOT NULL, attivita TEXT NOT NULL, partenza TEXT NOT NULL, arrivo TEXT NOT NULL, origine TEXT NOT NULL CHECK (origine IN ('reale','simulato','misto')), aggiornato TEXT NOT NULL, PRIMARY KEY (turno, attivita));
CREATE TABLE pesi (linea TEXT PRIMARY KEY, peso_t REAL, vmax_kmh REAL, azzerati TEXT, aggiornato TEXT NOT NULL);

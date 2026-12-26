// ===== (20/12, Cesare) FORMATO DATI STABILE: i dati salvati sul telefono non si perdono con gli aggiornamenti (beta tester) =====
// Tutti i dati stanno in localStorage con chiavi "turno.*" (elenco e forma in DATI.md del repo). REGOLE, da non cambiare:
// 1) negli aggiornamenti si possono solo AGGIUNGERE campi facoltativi (con un valore di base quando mancano): mai rinominare o togliere
//    una chiave o un campo, mai cambiarne unità o significato. I campi che questa versione non conosce si conservano (fdConserva).
// 2) se un cambiamento serve davvero: nuova funzione in FD_MIGRA (da N a N+1) che lavora solo aggiungendo, e FD_SCHEMA sale di 1.
//    Prima di cambiare una chiave la migrazione ne salva il valore vecchio in turno.prima.<N+1>.<chiave> (fdScrivi lo fa da solo).
// 3) un dato illeggibile non si sovrascrive mai: prima se ne fa una copia in turno.danneggiato.<chiave>.<ora>.
// 4) l'indirizzo del sito e l'id dell'app Android (it.ferroregistro.app) non cambiano mai: i dati sono legati lì.
// La prova automatica (test/dati/) carica dati vecchi di ogni versione nell'app nuova e fallisce se qualcosa si perde.
/* (23/12, Cesare) NIENTE GPS: l'app non chiede e non legge mai la posizione del telefono, la stima dagli orari. GEO c'è solo in Simulazione ed è finta. */
const GEO = null; /* (25/12, Cesare) il GPS serve solo alle previsioni (PV_GEO): mappa, segnalino, raggio d'azione e località non lo vedono mai */
const FD_SCHEMA = 2, FD_SK = "turno.schema";
// chiavi con testo semplice (non JSON)
const FD_TESTO = new Set(["turno.schema", "turno.benv", "turno.guida", "turno.suggerimenti", "turno.riposi", "turno.escludiRiposi", "turno.tortaU", "turno.pdfVerso", "turno.lineeOrdine", "turno.copiaDa", "turno.ultimaCopia", "turno.chiestoEsatto", "turno.tastoSonno"]);
const fdNostra = k => /^turno\./.test(k||""), fdCopia = k => /^turno\.(prima|danneggiato)\./.test(k||"");
const FD = {schema:0, nuovo:false, danneggiati:[], migrati:[]};
const fdId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function fdMettiDaParte(k, raw){ if (raw == null) return; try { localStorage.setItem("turno.danneggiato." + k.slice(6) + "." + Date.now(), raw); FD.danneggiati.push(k); } catch(e) {} }
function fdLeggi(k){ try { return JSON.parse(localStorage.getItem(k) || "null"); } catch(e) { return null; } }
// scrive una chiave durante una migrazione: prima la copia del valore vecchio (se la copia non riesce, la chiave resta com'era)
function fdScrivi(n, k, v){ const old = localStorage.getItem(k), c = "turno.prima." + n + "." + k.slice(6);
  if (old != null && localStorage.getItem(c) == null) localStorage.setItem(c, old);
  localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); FD.migrati.push(k); }
// conserva in n i campi di j che questa versione non conosce (dati scritti da una versione più nuova o futura)
function fdConserva(j, n){ if (!n || !j || typeof j !== "object" || Array.isArray(j)) return n; for (const k of Object.keys(j)) if (!(k in n)) n[k] = j[k]; return n; }
// coordinate dei punti: in gradi (lat/lon, 6 decimali). x,y = Mercatore in metri (come la mappa), restano anche loro.
const fdLon = x => +(x / 6378137 * 180 / Math.PI).toFixed(6), fdLat = y => +((2 * Math.atan(Math.exp(y / 6378137)) - Math.PI / 2) * 180 / Math.PI).toFixed(6);
// MIGRAZIONI: FD_MIGRA[n] porta i dati dalla versione n alla n+1. Devono poter girare più volte senza danni (anche dopo un Importa).
const FD_MIGRA = [
  // 0 → 1: dati di prima del 20/12. Nessun campo cambia: si aggiungono solo i codici (id) a punti e linee della mappa
  // e le coordinate in gradi dei punti, così linee, manovre e camminamenti si agganciano al codice e non solo al nome.
  (scrivi)=>{ const m = fdLeggi("turno.mappa.imp"); if (!m || typeof m !== "object") return; let c = false;
    (Array.isArray(m.poi) ? m.poi : []).forEach(p=>{ if (!p || typeof p !== "object") return; if (!p.id) { p.id = fdId("p"); c = true; }
      if (p.lat == null && isFinite(p.x) && isFinite(p.y)) { p.lat = fdLat(+p.y); p.lon = fdLon(+p.x); c = true; } });
    ["linee", "manovre", "camminamenti"].forEach(n=>(Array.isArray(m[n]) ? m[n] : []).forEach(l=>{ if (l && typeof l === "object" && !l.id) { l.id = fdId(n[0]); c = true; } }));
    if (c) scrivi("turno.mappa.imp", m); },
  // 1 → 2 (20/12, Cesare: "il senso opposto non è un'altra linea, è la stessa, cambiano solo le prestazioni"): la linea al contrario viene fusa nella prima.
  // Solo aggiunte: la prima riceve prestR (prestazioni a → da); la seconda resta salvata, segnata "unita" con l'id della prima, e l'app non la mostra più.
  (scrivi)=>{ const m = fdLeggi("turno.mappa.imp"); if (!m || typeof m !== "object" || !Array.isArray(m.linee)) return; const L = m.linee, rv = l => JSON.stringify((l.via || []).slice().reverse()); let c = false;
    L.forEach((l, i)=>{ if (!l || typeof l !== "object" || l.unita) return; for (let j = i + 1; j < L.length; j++) { const o = L[j]; if (!o || typeof o !== "object" || o.unita || o.da !== l.a || o.a !== l.da || JSON.stringify(o.via || []) !== rv(l)) continue;
        if (!l.id) l.id = fdId("l"); if (!(l.prestR || []).length && Array.isArray(o.prest) && o.prest.length) l.prestR = JSON.parse(JSON.stringify(o.prest)); if (o.ult && (!l.ult || o.ult > l.ult)) l.ult = o.ult;
        o.unita = l.id; c = true; break; } });
    if (c) scrivi("turno.mappa.imp", m); }
];
function fdMigra(da){ for (let n = Math.max(0, da|0); n < FD_SCHEMA; n++) { FD_MIGRA[n]((k, v)=>fdScrivi(n + 1, k, v)); localStorage.setItem(FD_SK, String(n + 1)); FD.schema = n + 1; } }
(function fdAvvio(){
  try {
    // 1) dati illeggibili: copia a parte prima che qualcuno li sovrascriva
    const ks = []; for (let i = 0; i < localStorage.length; i++) ks.push(localStorage.key(i));
    ks.forEach(k=>{ if (!fdNostra(k) || fdCopia(k) || FD_TESTO.has(k)) return; const raw = localStorage.getItem(k); try { JSON.parse(raw); } catch(e) { fdMettiDaParte(k, raw); } });
    // 2) versione dei dati: se è più nuova di questa app (app tornata indietro) non si tocca niente
    const s = parseInt(localStorage.getItem(FD_SK) || "0", 10) || 0; FD.schema = s;
    if (s > FD_SCHEMA) { FD.nuovo = true; return; }
    fdMigra(s);
  } catch(e) { console.warn("formato dati", e); }
})();
// tutte le chiavi dell'app tranne giorni, programmati e impostazioni (che nel file hanno un posto loro): per Esporta tutto e Importa
function fdAltri(){ const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i);
  if (fdNostra(k) && !/^turno\.(v2|prog)\./.test(k) && !["turno.impostazioni", "turno.indennita", "turno.rfr", FD_SK, "turno.tempi"].includes(k)) o[k] = localStorage.getItem(k); }
  const t = typeof pvPronto !== "undefined" && pvPronto ? pvCopia() : null; if (t) o["turno.tempi"] = t; return o; } // dei tempi solo le medie
// ===== (25/12, Cesare) DATI PRONTI PER UN DATABASE: "tutti i dati che registri devono sempre essere formattati in modo che un domani possano entrare in un database" =====
// Solo aggiunte (lo schema resta 2): data di modifica (aggiornato, UTC) su ogni elemento, traccia di quelli eliminati (turno.eliminati), fuso degli orari dei turni,
// codici accanto ai nomi (cod = stazione, id = punto dell'utente). Le date mancanti dei dati vecchi non si inventano: senza aggiornato = sconosciuta, più vecchia di tutte.
const DB_FUSO = "Europe/Rome", DB_ELIM = "turno.eliminati", DB_COLL = "turno.collegamenti", DB_LUO = "turno.luoghi";
const DB_MAPPA = {poi:"punto", linee:"linea", manovre:"manovra", camminamenti:"camminamento", spostamenti:"spostamento", binari:"binario"};
const dbOra = () => new Date().toISOString(), dbData = v => typeof v === "string" && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v) ? v : "";
const dbVoci = k => { const o = fdLeggi(k); return o && typeof o === "object" && Array.isArray(o.voci) ? o : {versione:1, voci:[]}; };
const dbMetti = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); } catch(e) { console.warn("dati", k, e); } };
// firma del contenuto: due versioni con la stessa firma dicono la stessa cosa. Fuori: date, valori calcolati, viaggi personali, codici che seguono i nomi
const DB_FUORI = new Set(["aggiornato", "fuso", "ult", "tempi", "tempiR", "med", "medR", "viaggi", "viaggiR", "unita", "viaRif", "daRif", "aRif", "cop", "ctl"]);
function dbFirma(x){ const f = v => { if (Array.isArray(v)) return v.map(f); if (!v || typeof v !== "object") return v; const r = {};
    for (const c of Object.keys(v).sort()) { if (DB_FUORI.has(c) || c[0] === "_") continue; const y = f(v[c]); if (y == null || y === "" || y === false || (Array.isArray(y) && !y.length)) continue; r[c] = y; } return r; }; return JSON.stringify(f(x)); }
// eliminati: [tipo, id] tolti e tornati. Resta solo il codice con la data, mai il contenuto
function dbEliminati(tolti, tornati){ const E = dbVoci(DB_ELIM), ch = (t, i) => t + "|" + i, via = new Set([...tolti, ...(tornati || [])].map(([t, i])=>ch(t, i))), n = E.voci.length;
  if (!tolti.length && !E.voci.some(v=>v && via.has(ch(v.tipo, v.id)))) return; const ora = dbOra();
  E.voci = E.voci.filter(v=>!(v && via.has(ch(v.tipo, v.id)))); for (const [tipo, id] of tolti) E.voci.push({tipo, id:String(id), eliminato:ora, aggiornato:ora}); dbMetti(DB_ELIM, E); }
const dbEliminato = (tipo, id) => { const v = dbVoci(DB_ELIM).voci.find(v=>v && v.tipo === tipo && v.id === String(id)); return v ? dbData(v.eliminato) || "0" : ""; };
// mette la data agli elementi nuovi o cambiati di un elenco (importa = arrivano da un file: vale la data del file). Restituisce i codici spariti e quelli presenti
function dbElenco(tipo, nuovi, vecchi, importa){ const V = new Map((Array.isArray(vecchi) ? vecchi : []).filter(x=>x && x.id).map(x=>[String(x.id), x])), qui = new Set(), ora = dbOra();
  for (const x of nuovi || []) { if (!x || typeof x !== "object" || !x.id) continue; const v = V.get(String(x.id)); qui.add(String(x.id));
    if (v && dbFirma(v) === dbFirma(x)) { if (v.aggiornato) x.aggiornato = v.aggiornato; else if (!importa) delete x.aggiornato; }
    else if (!importa || !dbData(x.aggiornato) || (!v && dbEliminato(tipo, x.id))) x.aggiornato = ora; }
  return {tolti:[...V.keys()].filter(i=>!qui.has(i)).map(i=>[tipo, i]), qui:[...qui].map(i=>[tipo, i])}; }
// turno programmato pronto da scrivere nel giorno d
function dbProg(d, p, importa){ if (!p || typeof p !== "object") return p; if (!p.fuso) p.fuso = DB_FUSO; if (p.esempio) return p; const v = fdLeggi("turno.prog." + d);
  if (v && dbFirma(v) === dbFirma(p)) { if (v.aggiornato) p.aggiornato = v.aggiornato; else if (!importa) delete p.aggiornato; }
  else if (!importa || v || !dbData(p.aggiornato) || dbEliminato("programmato", d)) p.aggiornato = dbOra();
  return p; }
// codice di una stazione, uguale su tutti i telefoni: grado di longitudine e di latitudine (come i riquadri della mappa) e nome, es. "8_45.arona"
const dbCod = (nome, lat, lon) => Math.floor(lon) + "_" + Math.floor(lat) + "." + String(nome).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "-");
function dbStazione(nome){ if (typeof MP === "undefined" || !MP || !MP.tutte || !MP.indQ) return null; const L = MP.tutte.filter(s=>s.nome === nome && s.q && !s.poi).map(s=>({lat:+(s.q[1]*MP.indQ).toFixed(6), lon:+(s.q[0]*MP.indQ).toFixed(6)})); let g = L[0]; if (!g) return null;
  if (L.length > 1) { const s = MP.rete && MP.rete.S.find(s=>s.nome === nome && !s.poi); if (!s) return null; const la = fdLat(s.y), lo = fdLon(s.x); g = L.reduce((a, b)=>Math.hypot(b.lat - la, b.lon - lo) < Math.hypot(a.lat - la, a.lon - lo) ? b : a); } // nome doppio: quella che usa la mappa
  return {cod:dbCod(nome, g.lat, g.lon), ...g}; }
// riferimento di un nome: punto dell'utente {id, lat, lon}, stazione {cod, lat, lon}, altrimenti quello già salvato
function dbRif(nome, poi, noti){ const p = (poi || []).find(p=>p && p.id && p.nome === nome); if (p) return {id:p.id, lat:p.lat, lon:p.lon}; return dbStazione(nome) || (noti && noti.get(nome)) || null; }
// codici accanto ai nomi nella mappa: localita (base, preferite, sigle), viaRif (tappe) e cod negli estremi. I nomi restano e comandano loro
function dbCodici(o, prima){ const noti = new Map(), ric = r => { if (r && r.nome && (r.id || r.cod)) noti.set(r.nome, r.id ? {id:r.id, lat:r.lat, lon:r.lon} : {cod:r.cod, lat:r.lat, lon:r.lon}); };
  for (const m of [prima, o]) if (m) { (Array.isArray(m.localita) ? m.localita : []).forEach(ric); for (const k in DB_MAPPA) (Array.isArray(m[k]) ? m[k] : []).forEach(l=>{ if (l && Array.isArray(l.viaRif)) l.viaRif.forEach(ric); }); }
  const pref = Array.isArray(o.pref) ? o.pref : [], sig = o.sigle && typeof o.sigle === "object" ? o.sigle : {}, nomi = [...new Set([o.base, ...pref, ...Object.keys(sig)].filter(Boolean))];
  if (nomi.length || o.localita) o.localita = nomi.map(nome=>({nome, ...(dbRif(nome, o.poi, noti) || {}), ...(nome === o.base ? {base:true} : {}), ...(pref.includes(nome) ? {preferita:true} : {}), ...(sig[nome] ? {sigla:sig[nome]} : {})}));
  for (const k of ["linee", "manovre", "camminamenti", "spostamenti"]) for (const l of Array.isArray(o[k]) ? o[k] : []) { if (!l || typeof l !== "object") continue;
    if (Array.isArray(l.via) && l.via.length) l.viaRif = l.via.map(nome=>({nome, ...(dbRif(nome, o.poi, noti) || {})})); else delete l.viaRif;
    for (const d of ["da", "a"]) { const r = l[d + "Rif"]; if (r && r.id || !l[d] || (o.poi || []).some(p=>p && p.nome === l[d])) continue; const s = dbStazione(l[d]); if (!s) continue;
      if (!r) l[d + "Rif"] = s; else if (Math.hypot(r.lat - s.lat, r.lon - s.lon) < .02) r.cod = s.cod; else delete r.cod; } } }
// la mappa pronta da scrivere: date, codici; restituisce chi registra gli eliminati, da chiamare dopo aver scritto
function dbMappa(o, importa){ const v = fdLeggi("turno.mappa.imp") || {}, tolti = [], qui = [];
  for (const k in DB_MAPPA) { if (!Array.isArray(o[k])) { if (Array.isArray(v[k])) tolti.push(...v[k].filter(x=>x && x.id).map(x=>[DB_MAPPA[k], x.id])); continue; }
    o[k].forEach(x=>{ if (x && typeof x === "object" && !x.id) x.id = fdId(k[0]); }); const r = dbElenco(DB_MAPPA[k], o[k], v[k], importa); tolti.push(...r.tolti); qui.push(...r.qui); }
  const gen = m => dbFirma({base:m.base, raggio:+m.raggio || 0, pref:m.pref, loco:m.loco, sigle:m.sigle}); if (gen(o) !== gen(v)) o.aggiornato = dbOra(); else if (v.aggiornato) o.aggiornato = v.aggiornato;
  dbCodici(o, v); return () => dbEliminati(tolti, qui); }
const dbSicuro = f => { try { return f(); } catch(e) { console.warn("dati", e); return null; } }; // una data che manca non deve mai fermare un salvataggio
// elenco gemello di un dato salvato in forma breve (coppie RFR, località scritte nei turni): una voce per riga, con codice, date ed eliminazione
function dbGemello(k, L, chiave, ora){ const o = dbVoci(k), prima = JSON.stringify(o), resta = new Set();
  for (const {rif, ...n} of L) { let v = o.voci.find(v=>v && v[chiave[0]] === n[chiave[0]] && (chiave.length < 2 || v[chiave[1]] === n[chiave[1]]));
    if (!v) { v = {id:fdId("v"), ...n}; if (ora) v.aggiornato = ora; o.voci.push(v); }
    else if (v.eliminato || Object.keys(n).some(c=>v[c] !== n[c])) { if (v.nome !== n.nome) for (const c of ["cod", "punto", "lat", "lon"]) delete v[c]; Object.assign(v, n, {aggiornato:ora || dbOra()}); delete v.eliminato; }
    if (rif) Object.assign(v, rif); resta.add(v); }
  for (const v of o.voci) if (v && !resta.has(v) && !v.eliminato) v.eliminato = v.aggiornato = ora || dbOra();
  if (o.voci.length && JSON.stringify(o) !== prima) dbMetti(k, o); }
const dbRfr = (L, ora) => dbGemello(DB_COLL, (Array.isArray(L) ? L : []).filter(x=>Array.isArray(x) && x.length === 2).map(([da, a])=>({tipo:"rfr", da, a})), ["da", "a"], ora);
const dbLuoghi = (o, ora) => { const m = fdLeggi("turno.mappa.imp"); dbGemello(DB_LUO, Object.entries(o && typeof o === "object" ? o : {}).map(([testo, nome])=>{ const r = dbRif(nome, m && m.poi); return {testo, nome, ...(r ? {rif:r.id ? {punto:r.id, lat:r.lat, lon:r.lon} : r} : {})}; }), ["testo"], ora); };
// quando l'elenco delle stazioni è caricato: codici che mancavano (nessuna data cambia)
function dbCompleta(){ dbSicuro(()=>{ if (FD.nuovo) return; const raw = localStorage.getItem("turno.mappa.imp"), o = fdLeggi("turno.mappa.imp"); if (o && typeof o === "object" && !Array.isArray(o)) { dbCodici(o); const s = JSON.stringify(o); if (s !== raw) localStorage.setItem("turno.mappa.imp", s); } dbLuoghi(fdLeggi("turno.mappa.luoghi"), null); }); }
// all'avvio e dopo un Importa: completa i dati di prima. Si può ripetere quante volte si vuole
function dbAvvio(){ dbSicuro(()=>{ if (FD.nuovo) return; const ks = []; for (let i = 0; i < localStorage.length; i++) ks.push(localStorage.key(i));
  for (const k of ks) if (/^turno\.(v2|prog)\./.test(k || "")) { const x = fdLeggi(k); if (x && typeof x === "object" && !Array.isArray(x) && !x.fuso && (x.data || x.id)) { x.fuso = DB_FUSO; localStorage.setItem(k, JSON.stringify(x)); } }
  const m = fdLeggi("turno.mappa.imp"); if (m && typeof m === "object") { let c = false; for (const k in DB_MAPPA) for (const x of Array.isArray(m[k]) ? m[k] : []) if (x && typeof x === "object" && !Array.isArray(x) && !x.id) { x.id = fdId(k[0]); c = true; } if (c) localStorage.setItem("turno.mappa.imp", JSON.stringify(m)); }
  const w = fdLeggi("turno.messaggi"); if (w && Array.isArray(w.contatti)) { let c = false; for (const x of w.contatti) if (x && typeof x === "object" && !x.id) { x.id = fdId("w"); c = true; } if (c) localStorage.setItem("turno.messaggi", JSON.stringify(w)); }
  dbRfr(fdLeggi("turno.rfr"), null); dbLuoghi(fdLeggi("turno.mappa.luoghi"), null); dbRipulisci(); }); }
// un elemento presente non può stare tra gli eliminati
function dbRipulisci(){ const E = dbVoci(DB_ELIM); if (!E.voci.length) return; const qui = [], m = fdLeggi("turno.mappa.imp") || {}, w = fdLeggi("turno.messaggi") || {}, k = fdLeggi("turno.mercato") || {}, L = x => Array.isArray(x) ? x.filter(y=>y && y.id) : [];
  for (const n in DB_MAPPA) L(m[n]).forEach(x=>qui.push([DB_MAPPA[n], x.id])); L(w.contatti).forEach(x=>qui.push(["contatto", x.id])); [...L(k.rich), ...L(k.off)].forEach(x=>qui.push(["mercato", x.id]));
  for (const v of E.voci) if (v && (v.tipo === "programmato" || v.tipo === "turno") && localStorage.getItem((v.tipo === "turno" ? "turno.v2." : "turno.prog.") + v.id) != null) qui.push([v.tipo, v.id]);
  dbEliminati([], qui); }
// copia di sicurezza importata: si uniscono anche la traccia degli eliminati e le date dei collegamenti (vince la più recente)
function dbUnisci(altri){ for (const [k, ch] of [[DB_ELIM, v=>v.tipo + "|" + v.id], [DB_COLL, v=>v.da + "|" + v.a]]) dbSicuro(()=>{ const j = JSON.parse(altri[k] || "null"); if (!j || !Array.isArray(j.voci)) return; const o = dbVoci(k), M = new Map(o.voci.filter(Boolean).map(v=>[ch(v), v]));
  for (const v of j.voci) { if (!v || typeof v !== "object") continue; const q = M.get(ch(v)); if (!q || (v.aggiornato || "") > (q.aggiornato || "")) M.set(ch(v), v); } if (M.size) dbMetti(k, Object.assign({}, j, o, {voci:[...M.values()]})); }); }
dbAvvio();

let BEN = null;
const vuotaApp = () => { try { return !frSim && !localStorage.getItem(IMP_KEY) && !Object.keys(localStorage).some(k=>k.startsWith("turno.v2.") || k.startsWith("turno.prog.")); } catch(e) { return false; } };
function apriBenv(p, info){ BEN = {p:p || 0, info, sez:IMP.sezione, ruolo:IMP.ruolo, impresa:IMP.impresa || "", base:baseOp()}; disegnaBenv(); apriDlg($("dBen")); }
function benvSalvaProfilo(){ const cambia = BEN.sez !== IMP.sezione || BEN.ruolo !== IMP.ruolo;
  const n = impNorm(Object.assign({}, IMP, {sezione:BEN.sez, ruolo:BEN.ruolo, impresa:BEN.impresa}, cambia ? {equipaggi:moduliSez(BEN.sez, BEN.ruolo), predefinito:null, giorni:giorniSez(BEN.sez, BEN.ruolo)} : {}));
  if (n) impSalva(n);
  try { const o = mpImp(), v = mpNomeEsatto(BEN.base) || String(BEN.base || "").trim(); // base operativa: casetta sulla Mappa, prima località dei turni
    if (v !== (o.base || "")) { o.base = v; if (v) o.pref = [v, ...o.pref.filter(x=>x !== v)]; mpSalvaImpL(o); mpRicarica(); } } catch(e) {} }
function fineBenv(vai){ try { localStorage.setItem("turno.benv", "fatto"); localStorage.setItem("turno.guida", "1"); } catch(e) {}
  if (!localStorage.getItem(IMP_KEY)) impSalva(IMP); BEN = null; $("dBen").close(); if (vai) { if (location.hash === "#" + vai) renderTutto(); else location.hash = vai; } else renderTutto(); }
function disegnaBenv(){
  const C = $("dBenC"), F = $("dBenF"), p = BEN.p; C.textContent = ""; F.textContent = "";
  const tit = ["Benvenuto in FerroRegistro", "La base della tua impresa", "I tuoi turni"][p]; $("dBenT").textContent = tit; $("bBenP").textContent = (p + 1) + " di 3"; $("bBenB").hidden = p === 0;
  const par = (t, cl) => { const e = document.createElement("p"); e.className = cl || "bIntro"; e.textContent = t; C.append(e); return e; };
  const voci = () => { const L = document.createElement("div"); L.className = "espL"; C.append(L); return (t, sub, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; const sm = document.createElement("small"); sm.textContent = sub; b.append(sm); b.addEventListener("click", fn); L.append(b); }; };
  const bott = (t, fn, go) => { const b = document.createElement("button"); b.type = "button"; if (go) b.className = "go"; b.textContent = t; b.addEventListener("click", fn); F.append(b); };
  if (p === 0) {
    par("Registra i tuoi turni, controlla i limiti del CCNL mentre lavori e tieni il conto di ore, notti, riposi e indennità. I dati restano solo sul telefono.");
    par("Dimmi per chi lavori: l'app carica i limiti e gli importi del tuo contratto. Li puoi cambiare quando vuoi dall'ingranaggio.", "iNota");
    const pf = document.createElement("div"); pf.className = "sI prof";
    const riga = (et, el, nota) => { const r = document.createElement("div"); r.className = "r tx"; const l = document.createElement("label"); l.textContent = et; el.id = "bP_" + et.replace(/\W+/g, ""); l.htmlFor = el.id;
      if (nota) { const sm = document.createElement("small"); sm.textContent = nota; l.append(sm); } r.append(l, el); pf.append(r); };
    const im = document.createElement("input"); im.type = "text"; im.maxLength = 40; im.value = BEN.impresa; im.placeholder = "es. il nome della tua impresa"; im.addEventListener("input", ()=>{ BEN.impresa = im.value; });
    const sz = document.createElement("select"); Object.entries(SEZ).forEach(([k, z])=>{ const o = document.createElement("option"); o.value = k; o.textContent = z.nome; sz.append(o); }); sz.value = BEN.sez;
    const ru = document.createElement("select"); const ruoli = () => { ru.textContent = ""; ruoliDi(BEN.sez).forEach(k=>{ const o = document.createElement("option"); o.value = k; o.textContent = RUOLI[k]; ru.append(o); }); if (!ruoliDi(BEN.sez).includes(BEN.ruolo)) BEN.ruolo = "PDM"; ru.value = BEN.ruolo; };
    ruoli(); sz.addEventListener("change", ()=>{ BEN.sez = sz.value; ruoli(); }); ru.addEventListener("change", ()=>{ BEN.ruolo = ru.value; });
    riga("Impresa", im); riga("Contratto", sz, "Sezione del CCNL Mobilità/Area AF 22/05/2025 (merci o passeggeri)"); riga("Ruolo", ru);
    const bs = document.createElement("input"); bs.type = "text"; bs.autocomplete = "off"; bs.maxLength = 60; bs.value = BEN.base || ""; bs.placeholder = "es. la stazione dove inizi i turni"; bs.addEventListener("input", ()=>{ BEN.base = bs.value; });
    riga("Base operativa", bs, "Le prime attività dei turni partono da qui. Sulla Mappa ha il simbolo della sede"); mpSuggSotto(bs, pf, v=>{ BEN.base = v; }); if (!MP.tutte) mpIndice().catch(()=>{});
    C.append(pf);
    bott("Salta", ()=>{ benvSalvaProfilo(); fineBenv(); }); bott("Avanti", ()=>{ benvSalvaProfilo(); BEN.p = 1; disegnaBenv(); }, true);
  } else if (p === 1) {
    par("All'inizio il curatore dei dati sei tu: norme, importi, accordi, punti e percorsi li modifichi come vuoi. Se nella tua impresa li cura un altro, togli la spunta: leggi la sua versione, uguale per tutti, e non la modifichi.");
    { const b = document.createElement("div"); b.className = "bCu"; const l = cuSpunta(curatore() ? "Curo io i miei dati" : "Leggo i dati preparati da un altro"); l.querySelector("input").addEventListener("click", ()=>disegnaBenv()); b.append(l); C.append(b); }
    { const b = document.createElement("div"); b.className = "bCu"; const t = document.createElement("h3"); t.textContent = "Che cosa fa il curatore"; b.append(t, ...cuCompiti()); C.append(b); }
    const v = voci();
    if (curatore()) v("Parto dai valori del CCNL", "Importi e limiti del contratto nazionale. Li correggi quando vuoi da Impostazioni", ()=>{ BEN.p = 2; disegnaBenv(); });
    else { v("Apri il file della base della tua impresa", "Il file .json mandato dal curatore", ()=>{ scegliFile(); BEN.p = 2; disegnaBenv(); }); v("Lo apro dopo", "Fino ad allora valgono i valori del CCNL. Il file si apre da Impostazioni › Dati base", ()=>{ BEN.p = 2; disegnaBenv(); }); }
    par("La spunta si cambia quando vuoi da Impostazioni › Dati base.", "iNota");
    par("Importi attuali: " + (INDS.accordo || "CCNL") + ".", "iNota");
  } else {
    if (BEN.info) par(BEN.info, "iNota benv").setAttribute("role", "status");
    par("Come vuoi inserire i turni? Puoi cambiare strada quando vuoi.");
    const v = voci();
    v("Li scrivo a mano nel Mese", "Tieni premuto un giorno e scegli Costruisci turno. Per i turni che si ripetono usa Copia turno e Incolla turno", ()=>fineBenv("mese"));
    v("Importo un file FerroRegistro", "Il file .json esportato da un'altra app FerroRegistro (Esporta › Tutti i dati)", ()=>{ scegliFile(); fineBenv("mese"); });
    v("Parto vuoto", "Apri il Turno del giorno e registri le attività mentre le fai", ()=>fineBenv("turno"));
    v("Prova con un mese di esempio", "Turni finti per vedere come funziona. Si cancellano con un tocco dal Mese", ()=>{ esempioCrea(); fineBenv("mese"); });
  }
  if (p > 0) bott("Chiudi", ()=>fineBenv(p === 2 ? "mese" : ""));
  const pt = document.createElement("div"); pt.className = "bPunti"; pt.setAttribute("aria-hidden", "true"); for (let i = 0; i < 3; i++) { const d = document.createElement("i"); if (i === p) d.className = "on"; pt.append(d); } C.append(pt);
}
$("bBenB").addEventListener("click", ()=>{ if (BEN && BEN.p > 0) { BEN.p--; disegnaBenv(); } });
$("dBen").addEventListener("cancel", e=>{ if (BEN) { e.preventDefault(); } }); // il benvenuto si chiude con Salta o scegliendo una strada
// DATI DI ESEMPIO: un mese finto (questo mese), segnato con esempio:true e la lista in turno.esempio. Cancella toglie solo quei giorni.
const ES_KEY = "turno.esempio";
const esempioGiorni = () => { try { const v = JSON.parse(localStorage.getItem(ES_KEY)||"[]"); return Array.isArray(v) ? v : []; } catch(e) { return []; } };
function esempioCrea(){
  const [y, m] = oggi().slice(0,7).split("-").map(Number), n = new Date(y, m, 0).getDate(), ks = [];
  const iso = d => kDi(d) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  // settimana tipo: 2 mattine, 2 pomeriggi, 1 notte, smonto, riposo; nella 2ª settimana un cambio turno troppo stretto (per vedere il bordo rosso)
  const SCH = [[6,0,450],[6,0,450],[13,30,450],[14,0,450],[22,0,420],null,null];
  const LUO = [["Verona Porta Nuova","Brennero"],["Milano Smistamento","Chiasso"],["Genova Sampierdarena","Alessandria"]];
  for (let g = 1; g <= n; g++) { const w = (g - 1) % 7; let x = SCH[w]; if (!x) continue; if (g === 11) x = [6,0,450];
    const k = y + "-" + pad(m) + "-" + pad(g), i0 = new Date(y, m-1, g, x[0], x[1]), f0 = new Date(i0.getTime() + x[2]*M), [da, a] = LUO[g % 3];
    let t = new Date(i0); const att = [];
    const add = (tipo, min, o) => { const f = new Date(t.getTime() + min*M); att.push(Object.assign({tipo, nome:tipo, inizio:iso(t), fine:iso(f), durata:min}, o||{})); t = f; };
    const treno = 40000 + g*10;
    add("Briefing", 15, {da, a:da}); add("Accessorie", 30, {da, a:da}); add("Treno", 150, {treno:String(treno), da, a}); add("Pausa", 30, {da:a, a});
    add("Treno", Math.round((f0 - t)/M) - 50, {treno:String(treno + 1), da:a, a:da}); add("Udt Off", 10, {da, a:da}); add("Manovra", 25, {da, a:da}); add("Debriefing", 15, {da, a:da});
    const pr = {data:k, codice:"Esempio " + (w + 1), mec:IMP.predefinito, fascia: x[0] >= 22 ? "notturno" : "diurno", inizio:iso(i0), fine:iso(f0), attivita:att, esempio:true};
    if (localStorage.getItem(KEYP(k)) || localStorage.getItem(KEY(k))) continue; // mai sopra un giorno vero
    try { localStorage.setItem(KEYP(k), JSON.stringify(pr)); } catch(e) {} MD[k] = {p:pr}; ks.push(k); }
  try { localStorage.setItem(ES_KEY, JSON.stringify(esempioGiorni().concat(ks))); } catch(e) {}
  meseCache.mese = null; meseV = oggi().slice(0,7); if (S && ks.includes(S.data)) carica(S.data); }
function esempioCancella(){
  const ks = esempioGiorni(); ks.forEach(k=>{ let p = null; try { p = JSON.parse(localStorage.getItem(KEYP(k))||"null"); } catch(e) {}
    if (!p || !p.esempio) return; try { localStorage.removeItem(KEYP(k)); localStorage.removeItem(KEY(k)); } catch(e) {} delete MD[k]; });
  RFR = RFR.filter(r=>!r.some(z=>ks.includes(z))); rfrSalva(); try { localStorage.removeItem(ES_KEY); } catch(e) {}
  meseCache.mese = null; msg("Esempio cancellato."); if (S && ks.includes(S.data)) { if (modifica) { modifica = false; base = null; sporco = false; } carica(S.data); } else renderTutto(); }
$("mEsX").addEventListener("click", e=>{ const b = e.currentTarget; if (!doppio(b, "Tocca ancora per cancellare")) return; esempioCancella(); });
// SUGGERIMENTI: uno alla volta, nella scheda dove servono, una volta sola (solo dopo il benvenuto: chi usa già l'app non li vede)
const SUGG = [["mese", "M", "Tieni premuto un giorno per inserire, copiare, incollare o eliminare un turno. Tienilo premuto e trascinalo per spostarlo su un altro giorno, in cassaforte o su FerroMercato."],
  ["meseRosso", "M", "Sotto il Mese trovi i giorni che non rispettano una regola del CCNL tra più giorni (riposi, RFR, notti): tocca il giorno per leggere quale. I colori sono spiegati nella Legenda."],
  ["turno", "T", "Modifica turno apre il calendario del giorno: aggiungi le attività e trascinale per cambiare gli orari. Doppio tocco su un giorno del Mese apre il suo turno."],
  ["guida", "G", "In servizio usa il tasto grande in basso: Inizia, poi Avanti chiude l'attività in corso e fa partire la prossima. A turno iniziato trovi anche Indietro, che azzera l'attività in corso e riapre la precedente, e Pausa, che inserisce un'attesa. Fuori programma serve per le altre attività non previste."],
  ["anno", "Y", "Qui vedi ore, notti e riposi settimanali dell'anno. Tocca un mese per aprirlo; tieni premuto il tasto Anno per le indennità."]];
const visti = () => { try { return new Set((localStorage.getItem("turno.suggerimenti")||"").split(",").filter(Boolean)); } catch(e) { return new Set(); } };
function suggerisci(vista){ const t = $("tip"); let on = false; try { on = localStorage.getItem("turno.guida") === "1"; } catch(e) {}
  if (!on) { t.hidden = true; return; }
  const v = visti(), gu = vista === "T" && !$("guida").hidden, x = SUGG.find(([id, w])=>!v.has(id) && (w === vista || (w === "G" && gu)) && !(id === "turno" && gu));
  if (!x) { t.hidden = true; return; }
  const sez = $({M:"vM", T:"vT", Y:"vY"}[vista]); if (!sez) { t.hidden = true; return; }
  $("tipT").textContent = x[2]; t.dataset.id = x[0]; t.hidden = false; if (t.parentNode !== sez || sez.firstElementChild !== t) sez.prepend(t); }
$("tipX").addEventListener("click", ()=>{ const t = $("tip"), v = visti(); v.add(t.dataset.id); try { localStorage.setItem("turno.suggerimenti", [...v].join(",")); } catch(e) {} t.hidden = true;
  const vista = location.hash === "#mese" ? "M" : location.hash === "#anno" ? "Y" : location.hash === "#turno" || !location.hash ? "T" : ""; if (vista) suggerisci(vista); });
if (!IN_ART && vuotaApp() && !sessionStorage.getItem("fr.base") && !/^#(mercato|mk=)/.test(location.hash)) setTimeout(()=>{ // (19/12) chi apre un link FerroMercato vede subito la richiesta
   if (location.hash && location.hash !== "#turno") location.hash = ""; apriBenv(); }, 400);
$("bSetX").addEventListener("click", ()=>$("dSet").close());

// (13/12, Cesare) SCHEDA MESE: tutti i giorni del mese a colpo d'occhio, si cambia mese con ‹ ›.
// Ogni turno sta nel giorno in cui inizia, con inizio e fine PROGRAMMATI; il giorno dopo "Smonto notte" se il turno sfora (solo se non inizia un altro turno).
// (13/12 sera) G: un tocco seleziona il giorno (e lo carica: il tasto Turno apre quello), niente cerchio sul giorno corrente; H: pressione lunga = menu del giorno;
// I: niente pallino svolto/in corso; K: icona sui festivi; M: colori (lavorativo azzurro, smonto blu, ferie verde, mutua rosso);
// O: pressione lunga sul tasto Mese = modalità indennità (importo € per giorno e riepilogo del mese). Si torna con un'altra pressione lunga o col tasto Indietro.
// Sta prima del primo carica(): renderTutto può disegnare il mese già all'apertura (#mese).

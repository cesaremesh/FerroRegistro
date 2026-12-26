var meseV = null, meseInd = false, selMese = null, ultimoTocco = {k:null, t:0}; const MD = {}; // MD[giorno] = {s, p} letti dall'archivio dell'anteprima web (altrimenti basta il telefono)
const meseCar = new Set();
function giornoDati(k){
  if (S && k === S.data) return {s: S, p: PRG || (()=>{ try { return JSON.parse(localStorage.getItem(KEYP(k))||"null"); } catch(e) { return null; } })()};
  let s = null, p = null; try { s = JSON.parse(localStorage.getItem(KEY(k))||"null"); } catch(e) {} try { p = JSON.parse(localStorage.getItem(KEYP(k))||"null"); } catch(e) {}
  const x = MD[k] || {}; return {s: x.s || s, p: x.p || p};
}
function giornoInfo(k){ // null = nessun turno; {assenza} = ferie/mutua; altrimenti inizio e fine programmati
  const {s, p} = giornoDati(k);
  if (s && s.assenza) return {assenza: s.assenza};
  let seq = s && s.seq && s.seq.length ? s.seq : null;
  if (!seq && !(s && s.svuotato) && p && p.attivita && p.attivita.length) seq = p.attivita.map(daProg);
  if (!seq) return null;
  const r = s && s.rif && s.rif.inizio && s.rif.fine ? s.rif : p && p.inizio && p.fine ? p : progPiano(seq);
  return {ini: r ? D(r.inizio) : null, fin: r ? D(r.fine) : null, codice: p && p.codice || ""};
}
function caricaMeseDb(mese){ // solo nell'anteprima web: i giorni stanno nell'archivio dell'artifact
  if (!db || db.locale || meseCar.has(mese)) return; meseCar.add(mese);
  const [y, m] = mese.split("-").map(Number), n = new Date(y, m, 0).getDate();
  Promise.all(Array.from({length:2*n}, (_, i)=>{ const k = mese + "-" + pad(i%n+1) + (i >= n ? "~2" : ""); MD[k] = MD[k] || {};
    return Promise.all([db.collection("servizi").doc(k).get().then(x=>{ if (x.exists) MD[k].s = x.data(); }).catch(()=>{}),
                        db.collection("turni").doc(k).get().then(x=>{ if (x.exists) MD[k].p = x.data(); }).catch(()=>{})]); }))
    .then(()=>{ if (location.hash === "#mese" && meseV === mese) renderMese(); else if (location.hash === "#settimana") renderSett(); else if (location.hash === "#anno" && annoV === mese.slice(0,4)) renderAnno(); });
}
// (15/12, Cesare) una casella per tipo di riposo nella striscia: RS, RG (riposo giornaliero), RFR. Senza la casella quel riposo non si disegna
// (per l'RS spariscono anche i giorni interi verdi e la metà verde dello smonto). Si ricorda sul telefono (turno.riposi).
let RIP = (()=>{ try { const v = localStorage.getItem("turno.riposi"); if (v != null) return new Set(v.split(",").filter(Boolean));
  return new Set(localStorage.getItem("turno.escludiRiposi") === "1" ? [] : ["rs", "rg", "rfr"]); } catch(e) { return new Set(["rs", "rg", "rfr"]); } })();
const tipoRip = x => x.rfr ? "rfr" : x.rs ? "rs" : "rg";
// (15/12 sera, Cesare) mutua: croce rossa con i bracci arrotondati, su un tondo bianco perché il giorno è già rosso
const ICO_MUTUA = '<svg class="mu" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#fff"/><path d="M12 6.2v11.6M6.2 12h11.6" stroke="#d62828" stroke-width="4.4" stroke-linecap="round"/></svg>';
// (19/12, Cesare) ferie: ombrellone da spiaggia, su tondo bianco come la croce della mutua (il giorno è già verde)
const ICO_FERIE = '<svg class="mu" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#fff"/><path d="M12 11v8.2" stroke="#6b4a24" stroke-width="2.2" stroke-linecap="round"/><path d="M3.4 11.6Q4.6 3.6 12 3.4Q19.4 3.6 20.6 11.6Q18.5 9.8 16.3 11.6Q14.2 9.8 12 11.6Q9.8 9.8 7.7 11.6Q5.5 9.8 3.4 11.6z" fill="#e8512e"/><path d="M12 3.4Q9 6 7.7 11.6Q9.8 9.8 12 11.6Q14.2 9.8 16.3 11.6Q15 6 12 3.4z" fill="#ffc83d"/></svg>';
// (19/12, Cesare) smonto notte: simbolo al posto della scritta SM. Luna che tramonta dietro l'orizzonte, con la freccia in giù (la notte finisce)
const ICO_SM = '<svg class="smI" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.2 3.2A7.2 7.2 0 1 0 19.6 14.2 5.8 5.8 0 0 1 13.2 3.2z" fill="#dfe6ff"/><path d="M2.5 16.2h19" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M12 17.6v4.2M9.6 19.6l2.4 2.3 2.4-2.3" stroke="#ffd24d" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// (15/12 sera, Cesare) accanto al numero del giorno: sole = turno diurno, luna = turno notturno (tocca la fascia 0-5)
const ICO_SOLE = '<svg class="mu" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.6" fill="#ffc93c"/><path d="M12 2.2v3M12 18.8v3M2.2 12h3M18.8 12h3M5.1 5.1l2.1 2.1M16.8 16.8l2.1 2.1M5.1 18.9l2.1-2.1M16.8 7.2l2.1-2.1" stroke="#ffc93c" stroke-width="2.2" stroke-linecap="round"/></svg>';
const ICO_LUNA = '<svg class="mu" viewBox="0 0 24 24" aria-hidden="true"><path d="M15.6 2.8A9.4 9.4 0 1 0 21.2 15 7.6 7.6 0 0 1 15.6 2.8z" fill="#dfe6ff"/></svg>';
// (23/12, Cesare) turno o riposo irregolare: segnale di pericolo al posto del solito pittogramma
const ICO_PER = '<svg class="mu per" viewBox="0 0 24 24" aria-hidden="true"><path class="pB" d="M12 3.4 21.6 20.4H2.4z"/><path class="pN" d="M12 4.4 20.6 19.8H3.4z"/><path class="pS" d="M12 9.6v4.6M12 17.2v.1"/></svg>';
const ICO_FESTA = '<svg class="fe" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.6 6.1 6.6.5-5 4.3 1.6 6.4L12 16.4l-5.8 3.4 1.6-6.4-5-4.3 6.6-.5z"/></svg>';
const eFerie = a => a === "ferie" || a === "ferieap", clAss = a => a === "ferieap" ? "ferie ferieap" : a; // (25/12, Cesare) ferieap = ferie dell'anno precedente
const nomeAss = a => a === "ferie" ? "Ferie" : a === "ferieap" ? "Ferie ap" : a === "permesso" ? "Permesso" : a === "festivo" ? "Rec. festivo" : "Mutua";
const oreAss = (a, k) => a === "festivo" ? 0 : indsDi(k).oreAssenza; // (15/12) il giorno di riposo per festività non vale ore // (15/12) permesso = ex festività (art. 29 p. 4)
const giornoIt = k => { const [y, m, g] = dataDi(k).split("-").map(Number), d = new Date(y, m-1, g); return GIORNI[d.getDay()] + " " + g + " " + MESI[m-1] + (nTurno(k) === 2 ? " (2° turno)" : ""); };
function smontoDi(k){ // turno del giorno prima che finisce dopo la mezzanotte di k
  const [y, m, g] = k.split("-").map(Number), ieri = new Date(y, m-1, g-1), kI = ieri.getFullYear() + "-" + pad(ieri.getMonth()+1) + "-" + pad(ieri.getDate()), iI = giornoInfo(id2(kI)) || giornoInfo(kI);
  return iI && iI.fin && stessoG(iI.fin, new Date(y, m-1, g)) && iI.fin > new Date(y, m-1, g) ? iI : null;
}
// (14/12, Cesare) dati di più giorni per Mese e Anno: ogni turno come intervallo (inizio-fine). Per i turni conclusi gli orari effettivi, per gli altri i programmati.
// Ferie e mutua occupano tutto il giorno (non sono riposo). Interpretazione: l'intervallo tra un turno e un giorno di ferie/mutua conta solo fino a quel giorno.
const kDi = d => d.getFullYear() + "-" + pad(d.getMonth()+1) + "-" + pad(d.getDate());
const d0Di = k => { const [y, m, g] = dataDi(k).split("-").map(Number); return new Date(y, m-1, g); };
const kPiu = (k, n) => { const d = d0Di(k); d.setDate(d.getDate() + n); return kDi(d); };
const concT = T => !!T && !T.assenza && Array.isArray(T.seq) && T.seq.length > 0 && (!!T.chiuso || T.seq.every(a=>a.stato==="fatta"));
function bloccoDi(k){ // {k, ini, fin (per riposi e notti), pIni, pFin (programmati, per il calendario), ass, conc}
  const info = giornoInfo(k); if (!info) return null;
  if (info.assenza) { const a = d0Di(k), b = new Date(a); b.setDate(b.getDate()+1); return {k, ini:a, fin:b, pIni:a, pFin:b, ass:info.assenza}; }
  const {s} = giornoDati(k), conc = concT(s); let ini = info.ini, fin = info.fin;
  if (conc) { let i = null, f = null; for (const a of s.seq) { const x = D(a.inizio), y = D(a.fine); if (x && (!i || x < i)) i = x; if (y && (!f || y > f)) f = y; } if (i && f && f > i) { ini = i; fin = f; } }
  // (19/12, Cesare) orari effettivi oltre 24 h = turno rimasto aperto: per Mese, Settimana, riposi e notti valgono i programmati
  let dubbio = false; if (conc && info.ini && info.fin && fin - ini > 24*3600000) { ini = info.ini; fin = info.fin; dubbio = true; }
  if (!ini || !fin || fin <= ini) return null;
  return {k, ini, fin, pIni: info.ini || ini, pFin: info.fin || fin, conc, codice: info.codice, dubbio};
}
function blocchi(k0, k1){ const out = []; for (let k = k0; k <= k1; k = kPiu(k, 1)) for (const id of [k, id2(k)]) { const b = bloccoDi(id); if (b) out.push(b); } return out.sort((a, b)=>a.ini - b.ini); }
// RFR tra due turni (Cesare 14/12): collegamento fatto a mano (pressione lunga, "Collega con RFR"). Si salva a parte (turno.rfr) e va in Esporta.
// Se uno dei due turni sparisce (Togli, svuotato, ferie/mutua) il collegamento si cancella con lui.
const RFR_KEY = "turno.rfr";
let RFR = (()=>{ try { const v = JSON.parse(localStorage.getItem(RFR_KEY)||"[]"); return Array.isArray(v) ? v.filter(x=>Array.isArray(x) && x.length===2) : []; } catch(e) { return []; } })();
const rfrSalva = () => { try { localStorage.setItem(RFR_KEY, JSON.stringify(RFR)); } catch(e) {} dbSicuro(()=>dbRfr(RFR, dbOra())); };
let rfrSel = null, rfrCand = null;
function rfrValidi(){
  const ok = RFR.filter(([a, b])=>{ const x = giornoInfo(a), y = giornoInfo(b); return x && y && !x.assenza && !y.assenza; });
  if (ok.length !== RFR.length && !IN_ART) { RFR = ok; rfrSalva(); } // nell'anteprima web i giorni arrivano dall'archivio un po' dopo: lì non si cancella niente
  return ok; }
const rfrDi = k => RFR.find(([a, b])=>a===k || b===k);
function rfrCollega(k1, k2){
  const b1 = bloccoDi(k1), b2 = bloccoDi(k2); if (!b1 || !b2 || b1.ass || b2.ass || k1 === k2) return false;
  const [A, B] = b1.ini < b2.ini ? [b1, b2] : [b2, b1]; if (B.ini <= A.fin) return false;
  RFR = RFR.filter(([a, b])=>a !== A.k && b !== B.k); RFR.push([A.k, B.k]); rfrSalva(); return true; }
// intervalli tra turni consecutivi: RFR (collegati) e RS (almeno IMP.rsOre ore). Oltre 7 giorni senza turni = dati mancanti, non si conta.
// (15/12, Cesare) i giorni festivi non sono mai RS (art. 29 p. 2.4: il festivo che cade nel riposo dà un'altra giornata): si tolgono dall'intervallo
// e restano RS solo i tratti che, senza i festivi, arrivano ancora a IMP.rsOre ore.
function senzaFestivi(da, a){
  const out = []; let s = da; const g = new Date(da); g.setHours(0,0,0,0);
  for (; g < a; g.setDate(g.getDate()+1)) { if (!eFestivo(g)) continue; const g1 = new Date(g); g1.setDate(g1.getDate()+1);
    if (g > s) out.push([s, new Date(g)]); if (g1 > s) s = g1; }
  if (a > s) out.push([s, a]); return out; }
function intervalli(blk){
  const rsA = avRsP(blk), out = [], soglia = k => { const I = impDi(k); return (rsA && rsA[k] || I.rsP && I.rsP[k] || I.rsOre)*3600000; }, lk = new Set(rfrValidi().map(([a, b])=>a + "|" + b)); let A = null;
  for (const B of blk) { if (A && B.ini > A.fin) { const ms = B.ini - A.fin, rfr = !A.ass && !B.ass && lk.has(A.k + "|" + B.k);
      if (rfr) out.push({da:A.fin, a:B.ini, ore:ms/3600000, rfr, rs:false, A, B});
      else if (ms <= 7*24*3600000) senzaFestivi(A.fin, B.ini).forEach(([da, a])=>{ const rs = a - da >= soglia(B.k); // (15/12) quello che non arriva all'RS è riposo giornaliero (RG)
        if (rs || (!A.ass && !B.ass)) out.push({da, a, ore:(a - da)/3600000, rfr:false, rs, rg:!rs, A, B}); }); }
    if (!A || B.fin > A.fin) A = B; }
  return out; }
// servizio notturno (1.9): turno che tocca la fascia 0-5
function notturno(b){ if (b.ass) return false; const g = new Date(b.ini); g.setHours(0,0,0,0);
  for (; g < b.fin; g.setDate(g.getDate()+1)) { const c = new Date(g); c.setHours(5); if (sovrap(b.ini, b.fin, g, c) > 0) return true; } return false; }
const oreIt = h => (Math.round(h*10)/10).toLocaleString("it-IT") + " h";
// (17/12, Cesare: "Vai così") CONTROLLI SU PIÙ GIORNI. Limiti in IMP.giorni (Normativa › Riposi e notti tra più giorni), regole e riferimenti in giorniSez().
// Il turno aperto conta com'è adesso (anche mentre lo rimoduli): per ogni attività l'orario effettivo se c'è, altrimenti il programmato.
function bloccoVivo(b){
  if (!S || !b || b.ass || b.k !== S.data || S.assenza || !S.seq || !S.seq.length) return b;
  let i = null, f = null; for (const a of S.seq) { const x = D(a.inizio) || D(a.p_ini), y = D(a.fine) || fineProg(a) || (x && a.dur ? new Date(x.getTime() + a.dur*M) : null);
    if (x && (!i || x < i)) i = x; if (y && (!f || y > f)) f = y; }
  return i && f && f > i ? Object.assign({}, b, {ini:i, fin:f}) : b; }
const blocchiCtl = (k0, k1) => blocchi(k0, k1).map(bloccoVivo).sort((a, b)=>a.ini - b.ini);
function in05(da, a){ let m = 0; const g = new Date(da); g.setHours(0,0,0,0); // minuti dentro la fascia 0-5
  for (; g < a; g.setDate(g.getDate()+1)) { const c = new Date(g); c.setHours(5); m += sovrap(da, a, g, c)/M; } return m; }
const durIt = ms => { const m = Math.round(ms/M); return Math.floor(m/60) + " h" + (m%60 ? " " + pad(m%60) + "'" : ""); };
const meseDi = b => dataDi(b.k).slice(0,7);
function controlli(BL){ return avControlli(controlliC(BL), BL); }
function controlliC(BL){ const IV = intervalli(BL); if (!PER) return controlliG(BL, IV); // ogni segnalazione con le regole del giorno del suo turno
  const G = new Map(), n = k => perAt(PER, dataDi(k)).dal; BL.forEach(b=>{ if (!G.has(n(b.k))) G.set(n(b.k), b.k); }); return [...G].flatMap(([d, k])=>conGiorno(k, ()=>controlliG(BL, IV)).filter(v=>n(v.k) === d)); }
function controlliG(BL, IV){ // -> [{k (turno), g (giorno della casella), t (testo), cit}]
  const G = IMP.giorni || giorniSez(IMP.sezione, IMP.ruolo), Z = sezDi(), X = Z.rif, sez = IMP.sezione, c3 = sez === "SP3", out = [], H = 3600000;
  const add = (b, t, cit, a, rip) => out.push({k:b.k, g:dataDi(b.k), t, cit: "CCNL 22/05/2025, " + cit, a: a ? a.k : null, r: rip ? rip.map(x=>x.k) : null}); // a = turno prima (riposo dopo di lui); r = i due turni attorno al riposo irregolare
  const T = BL.filter(b=>!b.ass), ASS = BL.filter(b=>b.ass), lk = new Set(rfrValidi().map(([a, b])=>a + "|" + b));
  const rel = T.map((A, i)=>{ const B = T[i+1]; if (!B) return null; // legame tra un turno e il successivo
    const gap = B.ini - A.fin, sep = gap > 7*24*H || gap < 0 || ASS.some(x=>x.ini < B.ini && x.fin > A.fin);
    const rfr = !sep && lk.has(A.k + "|" + B.k), rs = !sep && !rfr && IV.some(x=>x.rs && x.B === B);
    return {gap, sep, rfr, rs}; });
  const nt = T.map(notturno);
  T.forEach((A, i)=>{ const r = rel[i], B = T[i+1]; if (!r || r.sep) return;
    if (!r.rfr && !r.rs) { // riposo giornaliero in residenza
      let req = nt[i] ? G.rgN : G.rgD, perche = nt[i] ? "dopo un turno notturno" : "dopo un turno diurno";
      if (G.rg2N && nt[i]) { const pr = rel[i-1], secondo = i > 0 && nt[i-1] && pr && !pr.sep && !pr.rs && !pr.rfr, primo = nt[i+1];
        if (secondo || primo) { const dopoRfr = primo && !secondo && rel[i+1] && rel[i+1].rfr; req = Math.max(req, dopoRfr ? G.rg2NR : G.rg2N); perche = "tra due notti consecutive" + (dopoRfr ? ", la 2ª seguita da RFR" : ""); } }
      if (req && r.gap < req*H - 30000) add(B, "Riposo prima del turno: " + durIt(r.gap) + ", minimo " + numIt(req) + " h " + perche + " (fine del turno prima alle " + hm(A.fin) + ")", "2.7." + X + ".2 a)", A, [A, B]);
    }
    if (r.rs && A.fin.getHours() < 6 && B.ini.getHours() < 6) add(B, "Dopo il riposo settimanale il turno inizia alle " + hm(B.ini) + ": il turno prima è finito alle " + hm(A.fin) + ", quindi non si riprende prima delle 6", "art. 27 p. 1.11 e 2.4.4", A);
    if (r.rfr) {
      const n05 = in05(A.fin, B.ini), corto = (sez === "SP2" || c3) && r.gap >= 6*H && n05 >= 240;
      if (G.rfrMin && !corto && (r.gap < G.rfrMin*H - 30000 || n05 <= 0)) add(A, "RFR di " + durIt(r.gap) + (n05 <= 0 ? " che non tocca la fascia 0-5" : ", minimo " + numIt(G.rfrMin) + " h"), "2.7." + X + ".3 a)", null, [A, B]);
      if (G.assMax && B.fin - A.ini > G.assMax*H + 30000) add(A, "Assenza dalla residenza con RFR: " + durIt(B.fin - A.ini) + " (" + hm(A.ini) + " → " + hm(B.fin) + " del " + B.fin.getDate() + "), massimo " + numIt(G.assMax) + " h", "2.7." + X + ".3 " + (c3 ? "d)" : "c)"));
      const lav = (A.fin - A.ini) + (B.fin - B.ini); if (G.rfrSomma && lav > G.rfrSomma*H + 30000) add(A, "Lavoro di andata e ritorno con RFR: " + durIt(lav) + ", massimo " + numIt(G.rfrSomma) + " h", "2.7." + X + ".1 a)");
    }
  });
  // tra due riposi settimanali: notti e RFR
  let nN = 0, nR = 0, ultN = -9;
  T.forEach((A, i)=>{ const pr = rel[i-1]; if (i === 0 || !pr || pr.sep || pr.rs) { nN = 0; nR = 0; ultN = -9; }
    if (pr && pr.rfr && !pr.sep) { nR++; if (G.rfrTraRS && nR > G.rfrTraRS) add(T[i-1], nR + "° RFR tra due riposi settimanali (massimo " + numIt(G.rfrTraRS) + ")", "2.7." + X + ".3 " + (c3 ? "c)" : "b)")); }
    if (!nt[i]) return; nN++;
    if (G.nTraRS && nN > G.nTraRS) add(A, nN + "° servizio notturno tra due riposi settimanali (massimo " + numIt(G.nTraRS) + ")", "2.7." + X + ".5 a)");
    else if (sez === "SM" && nN === 3 && G.nTraRS === 3) {
      if (!IMP.terzaC && ultN === i - 1 && !(pr && pr.rfr)) add(A, "3° servizio notturno tra due RS subito dopo la notte precedente: il 3° non può essere consecutivo", "2.7.D.5 a)");
      else if (in05(A.ini, A.fin) > (IMP.terzaM || 1)*60) add(A, "3° servizio notturno tra due RS con " + Math.round(in05(A.ini, A.fin)) + "' nella fascia 0-5 (massimo 1 ora)", "2.7.D.5 a)"); }
    ultN = i; });
  // al mese
  const perM = {}, rfrM = {};
  T.forEach((A, i)=>{ const m = meseDi(A);
    if (nt[i]) { perM[m] = (perM[m]||0) + 1; if (G.nMese && perM[m] > G.nMese) add(A, perM[m] + "° servizio notturno nel mese (massimo " + numIt(G.nMese) + ")", "2.7." + X + ".5 b)"); }
    const r = rel[i]; if (r && r.rfr && !r.sep) { rfrM[m] = (rfrM[m]||0) + 1; if (G.rfrMese && rfrM[m] > G.rfrMese) add(A, rfrM[m] + "° RFR nel mese (massimo " + numIt(G.rfrMese) + ")", "2.7." + X + ".3 " + (c3 ? "c)" : "b)")); } });
  return out; }
// controlli attorno a un giorno: 6 settimane intorno, così i conteggi tra due RS e del mese sono completi
function controlliDi(k){ const g = dataDi(k), m0 = g.slice(0,7) + "-01", d = d0Di(m0); d.setMonth(d.getMonth()+1); d.setDate(0);
  return controlli(blocchiCtl(kPiu(m0, -21), kPiu(kDi(d), 21))); }

// TORTA delle attività (Cesare 14/12): solo turni conclusi (niente in corso né futuri). Doppio tocco = ore, minuti, percentuale.

var mTr = null, mTrFine = 0, mTrMangia = false, APP = (()=>{ try { return JSON.parse(localStorage.getItem("turno.appunti")||"null"); } catch(e) { return null; } })(), mAnnulla = null, mAnnT = null;
const mTrFatto = () => !!(mTr && mTr.armato) || frOraVera() - mTrFine < 700;
const clona = x => x == null ? null : JSON.parse(JSON.stringify(x));
// sposta di n giorni ogni data e ora dentro un turno: "2026-12-15 12:00" (ora locale) e "2026-12-15T11:00:00.000Z" (ISO). L'ora del giorno non cambia.
function spostaDate(x, n){
  if (typeof x === "string") { const m = x.match(/^(\d{4}-\d{2}-\d{2})((?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?)(Z|[+-]\d{2}:?\d{2})?$/); if (!m) return x;
    if (m[3]) { const d = new Date(x); if (isNaN(d)) return x; d.setDate(d.getDate() + n); return d.toISOString(); }
    return kPiu(m[1], n) + m[2]; }
  if (Array.isArray(x)) return x.map(v=>spostaDate(v, n));
  if (x && typeof x === "object") { const o = {}; for (const c in x) o[c] = spostaDate(x[c], n); return o; }
  return x; }
const giorniTra = (a, b) => Math.round((d0Di(b) - d0Di(a))/864e5);
const etTurno = k => { const b = bloccoDi(k); return giornoIt(k) + (b ? " " + hm(b.pIni) + "-" + hm(b.pFin) : ""); };
function datiDi(k){ const {s, p} = giornoDati(k); return {s: clona(s), p: clona(p)}; }
// i dati di un turno portati nel giorno (o 2° turno) dk; programmato = come turno da fare (senza orari effettivi)
function datiPer(d, da, dk, programmato){
  const n = giorniTra(da, dk); let s = d.s ? spostaDate(d.s, n) : null, p = d.p ? spostaDate(d.p, n) : null;
  if (!s || s.svuotato || s.assenza) s = s && s.assenza && !programmato ? s : vuoto(dk); // senza turno salvato resta il programmato
  s.id = dk; s.data = dk; if (p) { p.data = dk; delete p.turno; }
  if (programmato) { s.seq = (s.seq||[]).map(a=>Object.assign({}, a, {u:uid(), p_ini:a.p_ini || a.inizio || null, p_fine:a.p_fine || a.fine || null, inizio:null, fine:null, fermo:0, fermoDa:null, eventi:[], stato:"prog"}));
    s.chiuso = false; s.svuotato = false; ["attivita","cur","limiti","deadline","primaAssenza","assenza","aggiornato"].forEach(c=>delete s[c]); s.orig = s.seq.length ? clona(s.seq) : undefined; if (!s.orig) delete s.orig; }
  if (programmato || dataDi(dk) >= oggi()) { baSenzaCopia(s.seq); baSenzaCopia(s.orig); baSenzaCopia(p && p.attivita); }
  return {s, p}; }
function scriviG(k, d){ // d = {s, p}; d null = giorno (o 2° turno) vuoto
  const s = d ? (d.s || vuoto(k)) : Object.assign(vuoto(k), {svuotato:true}), p = d ? d.p : null; s.aggiornato = new Date().toISOString(); if (!s.fuso) s.fuso = DB_FUSO; if (p) dbSicuro(()=>dbProg(k, p)); const vp = p ? null : fdLeggi(KEYP(k));
  try { localStorage.setItem(KEY(k), JSON.stringify(s)); if (p) localStorage.setItem(KEYP(k), JSON.stringify(p)); else localStorage.removeItem(KEYP(k)); } catch(e) {}
  dbSicuro(()=>dbEliminati(vp && !vp.esempio ? [["programmato", k]] : [], p ? [["turno", k], ["programmato", k]] : [["turno", k]]));
  if (db && !db.locale) { db.collection("servizi").doc(k).set(clona(s)).catch(()=>{}); db.collection("turni").doc(k).set(p ? clona(p) : {}).catch(()=>{}); }
  MD[k] = {s, p: p || undefined}; }
function fotoG(ks){ const f = {rfr: clona(RFR), g: {}}; ks.forEach(k=>{ let ls = null, lp = null; try { ls = localStorage.getItem(KEY(k)); lp = localStorage.getItem(KEYP(k)); } catch(e) {} f.g[k] = {ls, lp, md: clona(MD[k] || null)}; }); return f; }
function rimettiG(f){
  for (const k in f.g) { const x = f.g[k]; dbSicuro(()=>{ const p = x.lp && JSON.parse(x.lp), vp = fdLeggi(KEYP(k)), via = []; if (p) x.lp = JSON.stringify(dbProg(k, p)); else if (vp && !vp.esempio) via.push(["programmato", k]); if (x.ls == null && localStorage.getItem(KEY(k)) != null) via.push(["turno", k]);
      dbEliminati(via, [...(p ? [["programmato", k]] : []), ...(x.ls != null ? [["turno", k]] : [])]); }); // (25/12) anche Annulla è una modifica
    try { x.ls == null ? localStorage.removeItem(KEY(k)) : localStorage.setItem(KEY(k), x.ls); x.lp == null ? localStorage.removeItem(KEYP(k)) : localStorage.setItem(KEYP(k), x.lp); } catch(e) {}
    if (x.md) MD[k] = x.md; else delete MD[k];
    if (db && !db.locale) { const s = x.md && x.md.s || (x.ls ? JSON.parse(x.ls) : vuoto(k)), p = x.md && x.md.p || (x.lp ? JSON.parse(x.lp) : {});
      db.collection("servizi").doc(k).set(clona(s)).catch(()=>{}); db.collection("turni").doc(k).set(clona(p)).catch(()=>{}); } }
  RFR = f.rfr; rfrSalva(); }
// 1° e 2° turno di un giorno in ordine: se c'è solo il 2° diventa il 1°; se il 2° inizia prima del 1° si scambiano (stessa data, nessuno spostamento)
function ordinaG(g, mappa){
  const a = giornoInfo(g), b = giornoInfo(id2(g)), rin = (x, y) => { RFR = RFR.map(r=>r.map(z=>z===x ? y : z===y ? x : z)); Object.keys(mappa).forEach(c=>{ if (mappa[c]===x) mappa[c] = y; else if (mappa[c]===y) mappa[c] = x; }); };
  if (!b || b.assenza) return;
  if (!a) { scriviG(g, datiPer(datiDi(id2(g)), id2(g), g)); scriviG(id2(g), null); rin(g, id2(g)); return; }
  if (!a.assenza && b.ini && a.ini && b.ini < a.ini) { const x = datiDi(g), y = datiDi(id2(g)); scriviG(g, datiPer(y, id2(g), g)); scriviG(id2(g), datiPer(x, g, id2(g))); rin(g, id2(g)); } }
function rfrPuliti(ks){ RFR = RFR.filter(([a, b])=>{ if (!ks.includes(a) && !ks.includes(b)) return true; const A = bloccoDi(a), B = bloccoDi(b); return A && B && !A.ass && !B.ass && B.ini > A.fin; }); rfrSalva(); }
// esegue un'operazione sui giorni ks, poi riordina, pulisce gli RFR, mostra il risultato con Annulla e apre il giorno di arrivo
function operaG(ks, fn, testo, arrivo){
  const tutti = [...new Set(ks.flatMap(k=>[dataDi(k), id2(k)]))], f = fotoG(tutti), mappa = {arrivo};
  if (S && tutti.includes(S.data)) { if (modifica) { modifica = false; base = null; sporco = false; } S = null; PRG = null; } // si rilegge dall'archivio (carica qui sotto)
  fn(); [...new Set(tutti.map(dataDi))].forEach(g=>ordinaG(g, mappa)); rfrPuliti(tutti);
  mAnnulla = {f, sel: selMese}; $("mAnnT").textContent = testo; $("mAnn").hidden = false; clearTimeout(mAnnT); mAnnT = setTimeout(()=>{ $("mAnn").hidden = true; mAnnulla = null; }, 20000);
  chiudiGio(); msg(""); selMese = mappa.arrivo; carica(mappa.arrivo);
  // (17/12, Cesare) avviso subito se lo spostamento rompe un riposo o un limite tra più giorni (il giorno compare anche tra quelli fuori regola sotto il Mese)
  try { const ar = mappa.arrivo, V = controlliDi(ar).filter(v=>v.k === ar || v.a === ar);
    if (V.length) { const w = document.createElement("b"); w.className = "mAvv"; w.textContent = " Attenzione: " + (V[0].k === ar ? V[0].t : giornoIt(V[0].k) + ": " + V[0].t) + (V.length > 1 ? " (e altre " + (V.length - 1) + ")" : "") + "."; $("mAnnT").append(w); } } catch(e) {} }
$("mAnnB").addEventListener("click", ()=>{ if (!mAnnulla) return; const a = mAnnulla; mAnnulla = null; clearTimeout(mAnnT); $("mAnn").hidden = true;
  if (S && a.f.g[S.data] && modifica) { modifica = false; base = null; sporco = false; } rimettiG(a.f); if (a.cassa) a.cassa(); selMese = a.sel; carica(a.sel || S.data); msg("Fatto: tutto com'era prima."); });
function spostaTurno(da, a){ // a = chiave libera (giorno o 2° turno)
  const et = etTurno(da); operaG([da, a], ()=>{ const d = datiDi(da); RFR = RFR.filter(r=>!r.includes(a)).map(r=>r.map(z=>z===da ? a : z)); scriviG(a, datiPer(d, da, a)); scriviG(da, null); },
    "Spostato: " + et + " → " + giornoIt(a) + ".", a); }
function scambiaTurni(x, y){
  operaG([x, y], ()=>{ const dx = datiDi(x), dy = datiDi(y); RFR = RFR.map(r=>r.map(z=>z===x ? y : z===y ? x : z)); scriviG(y, datiPer(dx, x, y)); scriviG(x, datiPer(dy, y, x)); },
    "Scambiati i turni di " + giornoIt(x) + " e " + giornoIt(y) + ".", y); }
function sostituisciCon(da, a){ // il turno (o l'assenza) di a si perde
  const et = etTurno(da); operaG([da, a], ()=>{ const d = datiDi(da); RFR = RFR.filter(r=>!r.includes(a)).map(r=>r.map(z=>z===da ? a : z)); scriviG(a, datiPer(d, da, a)); scriviG(da, null); },
    "Spostato al posto del turno di " + giornoIt(a) + ": " + et + ".", a); }
function copiaTurno(k){ const d = datiDi(k); APP = {k, et: etTurno(k), s: d.s, p: d.p}; try { localStorage.setItem("turno.appunti", JSON.stringify(APP)); } catch(e) {}
  chiudiGio(); msg("Turno copiato: tieni premuto un altro giorno e scegli Incolla turno."); renderMese(); }
function incolla(a){ if (!APP || assNo(a)) return;
  operaG([a], ()=>{ RFR = RFR.filter(r=>!r.includes(a)); scriviG(a, datiPer({s: clona(APP.s), p: clona(APP.p)}, APP.k, a, true)); }, "Incollato in " + giornoIt(a) + ": " + APP.et + ".", a); }
$("mAppX").addEventListener("click", ()=>{ APP = null; try { localStorage.removeItem("turno.appunti"); } catch(e) {} renderMese(); });
// rilasciato su un giorno: libero = si sposta subito; occupato = scelta nel menu del giorno
// (25/12, Cesare) giorno di assenza: niente turni finché non si toglie l'assenza. assNo(g) = true e spiega il perché, se g è un'assenza
function assDi(g){ const i = giornoInfo(dataDi(g)); return i && i.assenza || null; }
function assTesto(g){ g = dataDi(g); const t = giornoIt(g); return t[0].toUpperCase() + t.slice(1) + " è segnato " + nomeAss(assDi(g)) + ": qui non si può mettere un turno. Prima togli l'assenza: tieni premuto il giorno nel Mese e scegli Togli " + nomeAss(assDi(g)).toLowerCase() + "."; }
function assNo(g){ if (!assDi(g)) return false; $("dGioL").textContent = ""; $("dGioT").textContent = "Giorno di assenza"; $("dGioN").textContent = assTesto(g); apriDlg($("dGio")); return true; }
function lasciaSu(src, g, metà){
  if (g === dataDi(src) || assNo(g)) return;
  const i1 = giornoInfo(g), i2 = giornoInfo(id2(g)), tgt = metà || g, it = giornoInfo(tgt);
  if (!i1 && !i2) return spostaTurno(src, g);
  const L = $("dGioL"); L.textContent = ""; $("dGioT").textContent = "Sposta su " + giornoIt(g).replace(" (2° turno)", "");
  $("dGioN").textContent = etTurno(src) + " → " + giornoIt(g).replace(" (2° turno)", "") + ", dove c'è già " + (i1 && i1.assenza ? nomeAss(i1.assenza).toLowerCase() : i2 ? "due turni" : "un turno") + ".";
  const voce = (t, sub, fn, cl) => { const b = document.createElement("button"); b.type = "button"; if (cl) b.className = cl; b.textContent = t; const s = document.createElement("small"); s.textContent = sub; b.append(s); b.addEventListener("click", fn); L.append(b); };
  if (i1 && !i1.assenza && !i2) voce("Metti come secondo turno", "I due turni restano nello stesso giorno (casella divisa)", ()=>spostaTurno(src, id2(g)));
  if (it && !it.assenza) voce("Scambia i turni", "Il turno di " + giornoIt(tgt) + " va al posto di quello spostato", ()=>scambiaTurni(src, tgt));
  voce("Sostituisci " + (it && it.assenza ? nomeAss(it.assenza).toLowerCase() : "il turno"), (it && it.assenza ? nomeAss(it.assenza) : "Il turno di " + giornoIt(tgt)) + " si perde (lo recuperi con Annulla subito dopo)", e=>{
    const bt = e.currentTarget; if (!bt.dataset.ok) { bt.dataset.ok = "1"; bt.firstChild.textContent = "Tocca di nuovo per sostituire"; return; } sostituisciCon(src, tgt); }, "stop");
  voce("Lascia stare", "Non sposta niente", chiudiGio);
  const d = $("dGio"); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); }
// pressione sulle caselle del Mese: come premiLungo, ma su un turno dopo la vibrazione si può trascinare
function premiMese(el, chiave, lunga, tocco){
  let tm = null, x0 = 0, y0 = 0, fatta = false, eGiu = null;
  const fine = () => { window.removeEventListener("pointermove", muovi); window.removeEventListener("pointerup", su); window.removeEventListener("pointercancel", annulla);
    if (mTr) { clearTimeout(mTr.tFr); if (mTr.gh) mTr.gh.remove(); document.querySelectorAll(".trDst,.trSrc,.trPr").forEach(x=>x.classList.remove("trDst", "trSrc", "trPr")); $("mTrHold").textContent = ""; $("caHold").textContent = ""; caVassoio(false); }
    mTr = null; mTrFine = frOraVera(); };
  const sotto = e => { const x = document.elementFromPoint(e.clientX, e.clientY); return x && x.closest ? x : null; };
  function muovi(e){ if (!mTr || e.pointerId !== mTr.id) return;
    if (!mTr.drag) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < 12) return; mTr.drag = true;
      const gh = document.createElement("div"); gh.className = "mGhost"; const b = bloccoDi(mTr.src); gh.textContent = b ? hm(b.pIni) + "-" + hm(b.pFin) : "Turno";
      const s = document.createElement("small"); s.textContent = giornoIt(mTr.src); gh.append(s); document.body.append(gh); mTr.gh = gh; el.classList.remove("trPr"); el.classList.add("trSrc"); caFantasma(gh); caInizio(); }
    mTr.gh.style.left = e.clientX + "px"; mTr.gh.style.top = e.clientY + "px";
    const x = sotto(e), c = x && x.closest(".mG:not(.fuori)"), fr = x && x.closest("#mPrev,#mNext");
    const cs = caSotto(x, c, e), segna = cs || c; document.querySelectorAll(".trDst").forEach(z=>{ if (z !== segna && z !== fr) z.classList.remove("trDst"); });
    mTr.dst = c && !cs ? c.dataset.k : null; mTr.met = c && x.closest(".hf") ? x.closest(".hf").dataset.k : null; if (segna) segna.classList.add("trDst");
    if (fr) { fr.classList.add("trDst"); if (mTr.fr !== fr.id) { mTr.fr = fr.id; clearTimeout(mTr.tFr); const giro = () => { if (!mTr || mTr.fr !== fr.id) return; cambiaMese(fr.id === "mNext" ? 1 : -1); mTr.tFr = setTimeout(giro, 1000); }; mTr.tFr = setTimeout(giro, 650); } }
    else if (mTr.fr) { mTr.fr = null; clearTimeout(mTr.tFr); } }
  function su(e){ if (!mTr || e.pointerId !== mTr.id) return; const m = mTr; fatta = true; fine(); mTrMangia = true;
    if (!m.drag) { lunga(eGiu); return; }
    if (caLascia(m)) return;
    if (m.dst) lasciaSu(m.src, m.dst, m.met && dataDi(m.met) === m.dst ? m.met : null); }
  function annulla(e){ if (mTr && e.pointerId === mTr.id) { const t = mTr.torna; fine(); if (t) location.hash = "cassaforte"; else renderTutto(); } }
  el.addEventListener("pointerdown", e=>{ fatta = false; x0 = e.clientX; y0 = e.clientY; eGiu = e; clearTimeout(tm); if (mTr) return;
    tm = setTimeout(()=>{ fatta = true; try { navigator.vibrate && navigator.vibrate(30); } catch(_) {}
      const k = chiave(eGiu), i = k ? giornoInfo(k) : null;
      if ((meseInd || rfrSel) && !eCassa(k) || !i || i.assenza) { // niente da trascinare: menu subito, come prima; il click del dito che si alza non deve premere una voce
        const alza = () => { window.removeEventListener("pointerup", alza, true); mTrFine = frOraVera(); mTrMangia = true; }; window.addEventListener("pointerup", alza, true); lunga(eGiu); return; }
      mTr = {id: e.pointerId, src: k, el, armato: true, drag: false, dst: null}; el.classList.add("trPr");
      window.addEventListener("pointermove", muovi); window.addEventListener("pointerup", su); window.addEventListener("pointercancel", annulla); }, 550); });
  el.addEventListener("pointermove", e=>{ if (!mTr && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clearTimeout(tm); });
  ["pointerup","pointercancel","pointerleave"].forEach(ev=>el.addEventListener(ev, ()=>{ if (!mTr) clearTimeout(tm); }));

  el.addEventListener("contextmenu", e=>e.preventDefault());
  el.addEventListener("click", e=>{ if (fatta || frOraVera() - mTrFine < 400) { e.preventDefault(); fatta = false; return; } if (tocco) tocco(e); });
}
// durante il trascinamento il dito non deve far scorrere la pagina
document.addEventListener("touchmove", e=>{ if (mTr && mTr.armato) e.preventDefault(); }, {passive:false});
// il menu (o la scelta) si apre quando si alza il dito: il click che segue non deve premere la voce che ci finisce sotto
document.addEventListener("click", e=>{ if (mTrMangia && frOraVera() - mTrFine < 350) { e.preventDefault(); e.stopPropagation(); } mTrMangia = false; }, true);
document.querySelectorAll("#mChkL input").forEach(i=>i.addEventListener("change", ()=>{ i.checked ? RIP.add(i.dataset.r) : RIP.delete(i.dataset.r);
  try { localStorage.setItem("turno.riposi", [...RIP].join(",")); } catch(_) {} renderMese(); }));
$("mBandX").addEventListener("click", ()=>{ rfrSel = rfrCand = null; renderMese(); });
const cambiaMese = d => { const [y, m] = (meseV || oggi().slice(0,7)).split("-").map(Number), x = new Date(y, m-1+d, 1); meseV = x.getFullYear() + "-" + pad(x.getMonth()+1); renderMese(); };
$("mPrev").addEventListener("click", ()=>cambiaMese(-1)); $("mNext").addEventListener("click", ()=>cambiaMese(1));
$("mOggi").addEventListener("click", ()=>{ meseV = oggi().slice(0,7); renderMese(); });
// tasto Mese: tocco = orari, pressione lunga = indennità del mese (O)
premiLungo($("tM"), ()=>{ meseInd = !(location.hash === "#mese" && meseInd); meseV = (S && S.data || oggi()).slice(0,7); if (location.hash !== "#mese") location.hash = "mese"; else renderTutto(); },
  ()=>{ meseInd = false; meseV = (S && S.data || oggi()).slice(0,7); if (location.hash === "#mese") renderTutto(); });
// F e O: il tasto Indietro di Android (nativo.js) chiede prima alla pagina
window.indietroApp = () => { if (location.hash === "#cassaforte") { location.replace(location.pathname + location.search + "#mese"); return true; } // (23/12)
  if (S && S.cassa && !modifica && location.hash === "#turno") { location.replace(location.pathname + location.search + "#cassaforte"); return true; }
  if (location.hash === "#mese" && rfrSel) { rfrSel = rfrCand = null; renderTutto(); return true; }
  if (location.hash === "#mese" && meseInd) { meseInd = false; renderTutto(); return true; }
  if (location.hash === "#analisi") { anTorna(); return true; }
  if (location.hash === "#anno" && annoInd) { annoInd = false; renderTutto(); return true; }
  if (location.hash === "#mappa" && MP.dis && MP.dis.linea) { mpLineaTorna(MP.dis.linea.i, MP.dis.linea.kind); return true; }
  if (location.hash === "#mappa") { location.replace(location.pathname + location.search + "#turno"); return true; } // (19/12) dalla Mappa si torna al Turno
  if (location.hash === "#sonno") { location.replace(location.pathname + location.search + "#turno"); return true; } // (24/12) dal Sonno si torna al Turno
  if (location.hash === "#anno") { location.replace(location.pathname + location.search + "#mese"); return true; } // (14/12) dall'Anno si torna al Mese
  if (location.hash === "#settimana") { if (settV) meseV = settV.slice(0,7); location.replace(location.pathname + location.search + "#mese"); return true; } // (19/12) dalla Settimana si torna al Mese
  return false; };
// scorrere col dito a destra/sinistra cambia mese
(()=>{ let x0 = null, y0 = null; const gr = $("mGr");
  gr.addEventListener("touchstart", e=>{ const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, {passive:true});
  gr.addEventListener("touchend", e=>{ if (x0 == null || mTrFatto()) { x0 = null; return; } const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2*Math.abs(dy)) { cambiaMese(dx < 0 ? 1 : -1); anima($("vM"), dx < 0 ? 1 : -1); } }, {passive:true}); })();
// (19/12, Cesare) VISTA SETTIMANA, solo col telefono in orizzontale: si apre toccando il numero della settimana a destra di una riga del Mese.
// Calendario orario come un'agenda: 7 colonne 0-24 (lunedì-domenica) dove tutto sta alla sua ora esatta: turni (con le attività e le note dentro),
// smonto notte (il pezzo dopo la mezzanotte), ferie, mutua, permesso e recupero festivo, riposi RS/RG/RFR (quelli con la casella accesa nel Mese).
// Sotto, le statistiche come nel Mese ma solo di quella settimana. Scorrere cambia settimana; Indietro, o il telefono in verticale, torna al Mese.
// I turni conclusi stanno con gli orari effettivi, gli altri con i programmati; ore e condotta contano i turni che iniziano nella settimana.

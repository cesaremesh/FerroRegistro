const TORTA_G = [["treno","Condotta treno","#2E6FB7"],["loco","Accessorie locomotiva","#8FB8E0"],["scorta","Scorta","#3F8F99"],["brief","Briefing/debriefing","#b5bcc9"],["attesa","Attesa e soste","#6f7d91"],
  ["pausa","Pausa","#F3E3A1"],["auto","Auto","#9a9a9a"],["vettura","Vettura","#c07fd6"],["aula","Scuola/ufficio","#c9a26b"]];
const TORTA_U = ["ore","minuti","%"];
let tortaU = (()=>{ try { return TORTA_U.includes(localStorage.getItem("turno.tortaU")) ? localStorage.getItem("turno.tortaU") : "ore"; } catch(e) { return "ore"; } })();
function minutiAttivita(keys){ const m = {}; let n = 0;
  keys.flatMap(k=>[k, id2(k)]).forEach(k=>{ const {s} = giornoDati(k); if (!concT(s)) return; n++;
    s.seq.forEach(a=>{ const i = D(a.inizio), f = D(a.fine); if (!i || !f || f <= i) return; const g = gruppo(a.tipo); m[g] = (m[g]||0) + (f - i)/M; }); });
  return {m, n}; }
function torta(el, keys, quando){
  el.textContent = ""; el._keys = keys; el._quando = quando; const {m, n} = minutiAttivita(keys), tot = Object.values(m).reduce((a, b)=>a + b, 0);
  if (!tot) { const p = document.createElement("p"); p.className = "vuota"; p.textContent = "Nessun turno concluso " + quando + "."; el.append(p); return; }
  const fmt = v => tortaU === "minuti" ? Math.round(v) + "'" : tortaU === "%" ? (Math.round(v/tot*1000)/10).toLocaleString("it-IT") + " %" : oreMin(Math.round(v));
  const R = 60, r = 36, c = 66; let ang = -Math.PI/2, svg = `<svg viewBox="0 0 132 132" role="img" aria-label="Attività ${quando}">`;
  const voci = TORTA_G.filter(([g])=>m[g] > 0);
  voci.forEach(([g, , col])=>{ const a = m[g]/tot*2*Math.PI;
    if (a >= 2*Math.PI - 1e-6) svg += `<circle cx="${c}" cy="${c}" r="${(R+r)/2}" fill="none" stroke="${col}" stroke-width="${R-r}"/>`;
    else { const p = (rr, t) => (c + rr*Math.cos(t)).toFixed(2) + " " + (c + rr*Math.sin(t)).toFixed(2), l = a > Math.PI ? 1 : 0;
      svg += `<path d="M${p(R, ang)} A${R} ${R} 0 ${l} 1 ${p(R, ang + a)} L${p(r, ang + a)} A${r} ${r} 0 ${l} 0 ${p(r, ang)}Z" fill="${col}" stroke="#111413" stroke-width="1"/>`; }
    ang += a; });
  svg += `<text x="${c}" y="${c-2}" text-anchor="middle" fill="currentColor" font-size="15" font-weight="700">${tortaU === "%" ? "100 %" : fmt(tot)}</text><text x="${c}" y="${c+14}" text-anchor="middle" fill="#93a097" font-size="10.5">${n} ${n===1 ? "turno" : "turni"}</text></svg>`;
  el.insertAdjacentHTML("beforeend", svg); const ul = document.createElement("ul");
  voci.sort((a, b)=>m[b[0]] - m[a[0]]).forEach(([g, nome, col])=>{ const li = document.createElement("li"); li.innerHTML = `<i style="background:${col}"></i>`; const sp = document.createElement("span"); sp.textContent = nome; const b = document.createElement("b"); b.textContent = fmt(m[g]); li.append(sp, b); ul.append(li); });
  const tu = document.createElement("span"); tu.className = "tu"; tu.textContent = "Doppio tocco: ore, minuti, percentuale"; ul.append(tu); el.append(ul);
}
function tortaTocchi(el){ let t0 = 0; el.addEventListener("click", ()=>{ const t = frOraVera(); if (t - t0 < 400) { t0 = 0; tortaU = TORTA_U[(TORTA_U.indexOf(tortaU) + 1) % 3];
  try { localStorage.setItem("turno.tortaU", tortaU); } catch(e) {} document.querySelectorAll(".torta").forEach(x=>{ if (x._keys) torta(x, x._keys, x._quando); }); } else t0 = t; }); }

// fasce RS (verde) e RFR (viola) nelle caselle del Mese: all'ora esatta, attraverso i giorni; ogni giorno solare tutto dentro un RS si colora di verde chiaro
function giornoLargo(x){ if (x._lg) return x._lg; let best = 0, g = new Date(x.da); g.setHours(0,0,0,0);
  for (; g < x.a; g.setDate(g.getDate()+1)) { const g1 = new Date(g); g1.setDate(g1.getDate()+1); const w = Math.min(x.a, g1) - Math.max(x.da, g); if (w > best) { best = w; x._lg = g.getTime(); } } return x._lg; }
const sameK = (x, g0) => giornoLargo(x) === g0.getTime();
function fasce(cella, k, iv, irr){ // irr(x) = riposo irregolare
  const g0 = d0Di(k), g1 = new Date(g0); g1.setDate(g1.getDate()+1); let box = null, pieno = false;
  iv.forEach(x=>{ const a = Math.max(x.da, g0), b = Math.min(x.a, g1); if (b <= a) return; if (x.rs && x.da <= g0 && x.a >= g1) pieno = true;
    if (x.rfr && stessoG(x.da, x.a) && stessoG(x.da, g0) && cella.classList.contains("split")) return; // stesso giorno: la riga viola sta tra le due metà
    if (!box) { box = document.createElement("span"); box.className = "bds"; box.setAttribute("aria-hidden", "true"); cella.append(box); }
    const s = document.createElement("i"); s.className = "bd " + tipoRip(x); s.style.left = ((a - g0)/864e5*100) + "%"; s.style.width = ((b - a)/864e5*100) + "%";
    // (15/12) etichetta una volta sola, nel giorno dove il tratto è più largo; se lì è corto solo le ore, sotto un quarto di giorno niente
    if (!x._et && sameK(x, g0) && (b - a) >= 864e5*0.25) { s.textContent = ((b - a) >= 864e5*0.5 ? tipoRip(x).toUpperCase() + " " : "") + Math.round(x.ore) + "h"; x._et = true; }
    if (irr && irr(x) && sameK(x, g0)) { const ore = s.textContent ? Math.round((x.B.ini - x.A.fin)/3600000) + "h" : ""; s.classList.add("irr"); s.innerHTML = ICO_PER; s.append(ore); } // (23/12) triangolo al posto di RG/RFR
    box.append(s); });
  return pieno;
}
const recE = () => { const r = document.createElement("span"); r.className = "rec"; r.textContent = "REC"; return r; };
function renderMese(){
  if (!meseV) meseV = (S && S.data || oggi()).slice(0,7);
  const [y, m] = meseV.split("-").map(Number), n = new Date(y, m, 0).getDate(), primo = (new Date(y, m-1, 1).getDay() + 6) % 7; // lunedì = 0
  caricaMeseDb(meseV); const kP = meseV + "-01", kU = meseV + "-" + pad(n);
  $("mTit").textContent = MESI[m-1] + " " + y;
  const IM = meseInd ? indMese(meseV) : null;
  const BL = blocchi(kPiu(kP, -10), kPiu(kU, 10)), IVt = meseInd ? [] : intervalli(BL), IV = IVt.filter(x=>RIP.has(tipoRip(x))), rip = !meseInd && RIP.size > 0;
  const BLc = meseInd ? [] : blocchiCtl(kPiu(kP, -21), kPiu(kU, 21)), VIO = meseInd ? [] : controlli(BLc).concat(BLc.filter(b=>!b.ass && meseDi(b) === meseV).flatMap(b=>irrTurno(b.k).V)); // (17/12) controlli su più giorni; (23/12) anche quelli del singolo turno
  // (23/12, Cesare) il riposo irregolare si segna sulla sua striscia; se la striscia non si vede in questo mese si segna il turno
  const eRip = (v, x) => !!v.r && !!x.A && !!x.B && x.A.k === v.r[0] && x.B.k === v.r[1], irrRip = x => VIO.some(v=>eRip(v, x)), vistoRip = v => rip && !!v.r && IV.some(x=>eRip(v, x) && (dataDi(v.r[0]) === dataDi(v.r[1]) || kDi(new Date(giornoLargo(x))).startsWith(meseV))), IRR = new Set(VIO.filter(v=>!vistoRip(v)).map(v=>v.k));
  const FM = mkGiorniAttivi(); // (19/12) giorni con uno scambio FerroMercato in corso
  $("mChkL").hidden = meseInd; document.querySelectorAll("#mChkL input").forEach(i=>{ i.checked = RIP.has(i.dataset.r); });
  const gr = $("mGr"); if (mTr && mTr.el && gr.contains(mTr.el)) $("mTrHold").append(mTr.el); gr.textContent = ""; // (16/12) la casella trascinata resta viva (eventi del dito)
  ["Lun","Mar","Mer","Gio","Ven","Sab","Dom"].forEach((w,i)=>{ const d = document.createElement("div"); d.className = "wd" + (i===6 ? " dom" : ""); d.textContent = w; d.setAttribute("role","columnheader"); gr.append(d); });
  { const d = document.createElement("div"); d.className = "wd wS"; d.textContent = "Sett"; gr.append(d); } // (19/12, Cesare) numeri di settimana a destra, solo in orizzontale
  const setW = k => { const b = document.createElement("button"); b.type = "button"; b.className = "mW" + (k === lunDi(oggi()) ? " cur" : ""); b.textContent = settIso(d0Di(k)); b.setAttribute("aria-label", "Apri la settimana " + settIso(d0Di(k)));
    b.addEventListener("click", ()=>apriSett(k)); gr.append(b); };
  for (let i = 0; i < primo; i++) { const v = document.createElement("div"); v.className = "mG fuori"; gr.append(v); }
  let nLav = 0, nFe = 0, nAp = 0, nMu = 0, nPe = 0, nFs = 0, minTot = 0; const td = oggi(), kRec = meseInd ? null : turnoInCorso(); // (25/12, Cesare) turno in corso: REC al posto degli orari
  for (let g = 1; g <= n; g++) {
    const k = meseV + "-" + pad(g), g0 = d0Di(k), g1 = new Date(y, m-1, g+1), dow = (primo + g - 1) % 7, fes = eFestivo(g0);
    // ogni turno sta nel giorno in cui inizia; due turni che iniziano lo stesso giorno (RFR corto) dividono la casella in due metà (Cesare 14/12)
    const ass = BL.find(b=>b.ass && b.k===k), tur = ass ? [] : BL.filter(b=>!b.ass && b.pIni >= g0 && b.pIni < g1).slice(0, 2);
    const smo = !ass && !tur.length ? BL.find(b=>!b.ass && b.pIni < g0 && b.pFin > g0) : null;
    const chiavi = tur.length ? tur.map(b=>b.k) : [k];
    // (15/12) turno notturno (tocca la fascia 0-5) in indaco; smonto: seconda metà nel colore RS se da lì parte un RS che copre il resto del giorno
    const smRs = false; // (15/12 sera, Cesare) niente più metà verde dello smonto: l'RS resta nella striscia
    const cl = ass ? " " + clAss(ass.ass) : tur.length === 2 ? " split" : tur.length ? " lav" + (notturno(tur[0]) ? " not" : "") : smo ? " smo" + (smRs ? " smrs" : "") : "";
    const b = document.createElement("button"); b.type = "button"; b.dataset.k = k;
    b.className = "mG" + (rip ? " rip" : "") + (dow===6 ? " dom" : "") + (fes ? " fes" : "") + cl + (k===td ? " oggi" : "") + (tur.length < 2 && chiavi.includes(selMese) ? " sel" : "") + (tur.length < 2 && (chiavi.includes(rfrSel) || chiavi.includes(rfrCand)) ? " rfrA" : "");
    const nn = document.createElement("span"); nn.className = "n"; nn.textContent = g; b.append(nn);
    if (fes) b.insertAdjacentHTML("beforeend", ICO_FESTA);
    if (ass && ass.ass === "mutua") nn.insertAdjacentHTML("beforeend", ICO_MUTUA); else if (ass && eFerie(ass.ass)) nn.insertAdjacentHTML("beforeend", ICO_FERIE);
    tur.forEach(t=>nn.insertAdjacentHTML("beforeend", !meseInd && IRR.has(t.k) ? ICO_PER : notturno(t) ? ICO_LUNA : ICO_SOLE)); // (15/12 sera, Cesare) accanto al numero del giorno
    let et = giornoIt(k) + (fes ? ", festivo" : "");
    const riga = (cls, t) => { const s = document.createElement("span"); s.className = cls; s.textContent = t; b.append(s); return s; };
    if (ass) { ass.ass === "ferie" ? nFe++ : ass.ass === "ferieap" ? nAp++ : ass.ass === "permesso" ? nPe++ : ass.ass === "festivo" ? nFs++ : nMu++; riga("sm", nomeAss(ass.ass)); if (!meseInd && oreAss(ass.ass, k)) riga("o f", oreMin(Math.round(oreAss(ass.ass, k)*60))); et += ": " + nomeAss(ass.ass); }
    else if (tur.length === 2) { // casella divisa: turno 1 sopra, riga viola RFR (se collegati), turno 2 sotto
      tur.forEach((t, i)=>{ nLav++; minTot += (t.pFin - t.pIni)/M; const x = meseInd ? IM.giorni[t.k] : null;
        const h = riga("hf" + (notturno(t) ? " not" : "") + (t.k===selMese ? " sel" : "") + (t.k===rfrSel || t.k===rfrCand ? " rfrA" : ""), meseInd ? (x ? x.tot.toFixed(2).replace(".", ",") : "—") : t.k === kRec ? "" : hm(t.pIni)); if (t.k === kRec) h.append(recE()); else if (!meseInd) { const f = document.createElement("span"); f.className = "f"; f.textContent = hm(t.pFin); h.append(f); } h.dataset.k = t.k;
        if (i === 0 && !meseInd) { const lk = RFR.some(([a, z])=>a===tur[0].k && z===tur[1].k); if (lk && !meseInd && RIP.has("rfr")) { const l = riga("rl", "RFR"); if (irrRip({A:tur[0], B:tur[1]})) l.innerHTML = ICO_PER; } else riga("rl", "").style.background = "transparent"; } });
      et += ": due turni, " + tur.map(t=>hm(t.pIni) + "-" + hm(t.pFin) + (t.k === kRec ? " in corso" : "")).join(" e "); }
    else if (meseInd) { const x = tur.length ? IM.giorni[tur[0].k] : null; if (x) { riga("o", x.tot.toFixed(2).replace(".", ",")); et += ": indennità " + eur(x.tot); } else if (tur.length) et += ": turno"; else et += smo ? ": smonto notte" : ": nessun turno"; }
    else if (tur.length) { const t = tur[0]; nLav++; minTot += (t.pFin - t.pIni)/M; if (t.k === kRec) b.append(recE()); else { riga("o", hm(t.pIni)); riga("o f", hm(t.pFin)); } et += ": turno " + hm(t.pIni) + "-" + hm(t.pFin) + (t.k === kRec ? ", in corso" : ""); if (t.codice) b.title = t.codice; }
    else if (smo) { const s = document.createElement("span"); s.className = "smT"; s.innerHTML = ICO_SM; s.title = "Smonto notte"; s.append(document.createTextNode(hm(smo.pFin))); b.append(s); et += ": smonto notte fino alle " + hm(smo.pFin) + (smRs ? ", poi riposo settimanale" : ""); }
    else et += ": nessun turno";
    if (rip && fasce(b, k, IV, irrRip) && !cl) et += ", riposo settimanale";
    const vv = VIO.filter(v=>v.g === k); if (vv.length) { b.classList.add("vio"); et += ", " + (vv.length === 1 ? "una regola CCNL non rispettata" : vv.length + " regole CCNL non rispettate"); } // (15/12 sera, Cesare) i giorni di RS non si colorano più: l'RS si vede solo nella striscia riposi
    if (FM.has(k)) { const f = document.createElement("span"); f.className = "fmS"; f.append(icona("mk")); b.append(f); et += ", scambio FerroMercato in corso"; }
    b.setAttribute("aria-label", et);
    const chiave = e => { const h = e && e.target && e.target.closest && e.target.closest(".hf"); return h ? h.dataset.k : tur.length === 2 && e && e.clientY != null ? (e.clientY - b.getBoundingClientRect().top < b.offsetHeight/2 ? tur[0].k : tur[1].k) : chiavi[0]; };
    premiMese(b, chiave, e=>{ const kk = chiave(e);
      if (rfrSel) { if (kk === rfrSel) { rfrSel = rfrCand = null; renderMese(); return; } // tenere premuto il secondo turno conferma il collegamento
        if (rfrCollega(rfrSel, kk)) msg("Collegati con RFR: " + giornoIt(rfrSel) + " e " + giornoIt(kk) + "."); else msg("Non posso collegare: servono due turni, il secondo dopo la fine del primo.");
        rfrSel = rfrCand = null; renderMese(); return; }
      apriGiorno(kk); }, e=>{ // tocco; (13/12 sera, Cesare) doppio tocco: apre il turno, o in modalità indennità l'indennità di quel turno
      const kk = chiave(e);
      if (rfrSel) { if (kk !== rfrSel && giornoInfo(kk) && !giornoInfo(kk).assenza) rfrCand = kk; renderMese(); return; }
      const t = frOraVera(), doppioT = ultimoTocco.k === kk && t - ultimoTocco.t < 450; ultimoTocco = doppioT ? {k:null, t:0} : {k:kk, t};
      if (doppioT) { if (meseInd) { selMese = kk; location.hash = "indennita"; if (!S || S.data !== kk) carica(kk); else renderTutto(); } else vaiTurno(kk); return; }
      selMese = kk; if (!S || S.data !== kk) carica(kk); else renderMese(); });
    if (mTr && mTr.drag && mTr.dst === k) b.classList.add("trDst"); if (mTr && mTr.armato && mTr.src && !eCassa(mTr.src) && dataDi(mTr.src) === k) b.classList.add("trSrc");
    gr.append(b);
    if (dow === 6) setW(kPiu(k, -6));
  }
  { const du = (primo + n - 1) % 7; if (du !== 6) { for (let i = du; i < 6; i++) { const v = document.createElement("div"); v.className = "mG fuori"; gr.append(v); } setW(kPiu(kU, -du)); } }
  riempiMese(gr, Math.ceil((primo + n)/7));
  // collegamento RFR in corso
  const bd = $("mBand"); bd.hidden = !rfrSel;
  $("mEs").hidden = meseInd || !esempioGiorni().some(x=>x.startsWith(meseV)); // (17/12) mese di esempio
  $("mApp").hidden = !APP || meseInd; if (APP) $("mAppT").textContent = "Copiato: " + APP.et + ". Tieni premuto un giorno e scegli Incolla turno.";
  if (rfrSel) $("mBandT").textContent = "RFR dopo il turno di " + giornoIt(rfrSel) + ": tocca il secondo turno, poi tienilo premuto per collegarli." + (rfrCand ? " Scelto: " + giornoIt(rfrCand) + "." : "");
  // giorno selezionato (G)
  const ks = selMese && selMese.startsWith(meseV) ? selMese : null, iS = ks ? giornoInfo(ks) : null, sS = ks && !iS ? smontoDi(ks) : null, lk = ks && rfrDi(ks);
  $("mSel").innerHTML = ""; if (ks) { const b = document.createElement("b"); b.textContent = giornoIt(ks); $("mSel").append(b, document.createTextNode(": " +
    (iS && iS.assenza ? nomeAss(iS.assenza) : iS ? "turno " + (iS.ini ? hm(iS.ini) + "-" + hm(iS.fin) : "") + (iS.codice ? " · " + iS.codice : "") + (lk ? " · RFR " + (lk[0]===ks ? "dopo" : "prima") : "") + ". Il tasto Turno lo apre." : sS ? "smonto notte fino alle " + hm(sS.fin) : "nessun turno") +
    (meseInd && IM.giorni[ks] ? " Indennità " + eur(IM.giorni[ks].tot) + "." : ""))); }
  const mV = $("mVio"); mV.textContent = ""; if (ks) VIO.filter(v=>v.g === dataDi(ks) || v.r && dataDi(ks) >= dataDi(v.r[0]) && dataDi(ks) <= dataDi(v.r[1])).forEach(v=>{ const d = document.createElement("div"), sm = document.createElement("small");
    d.textContent = (v.g !== dataDi(ks) ? "Turno di " + giornoIt(v.k) + ": " : nTurno(v.k) === 2 ? "2° turno: " : "") + v.t; sm.textContent = v.cit; d.append(sm); mV.append(d); });
  { const mc = $("mAcc"); mc.textContent = ""; if (ks && !meseInd) mc.append(...avConsente(ks).map(v=>avFrase(v.t + ".", v.acc))); mc.hidden = !mc.childElementCount; }
  $("mOrari").hidden = meseInd; $("mInd").hidden = !meseInd;
  if (meseInd) { const t = IM.tot;
    $("iL2").textContent = MESI[m-1] + " " + y; $("iT2").textContent = eur(t.tot);
    $("iS2").textContent = t.n ? t.n + (t.n===1 ? " turno" : " turni") + " · nel cedolino di " + MESI[m % 12] : "Nessun turno svolto in questo mese";
    barre($("iB2"), t, {notturno: t.notM ? oreMin(t.notM) + " h" : "", domenicale: t.domGG ? String(t.domGG).replace(".", ",") + " GG" : "", festivo: t.fesM ? oreMin(t.fesM) + " h" : "",
      turno: t.n + " GG", trasferta: t.gT ? t.gT + " GG" : "", assenza: t.gA ? t.gA + " GG" : "", straord: t.strM ? oreMin(t.strM) + " h" : ""});
    $("iK2").textContent = t.n ? "Più ticket " + eur(t.ticket) + " (non entra nel netto)." + notaBase(t) : ""; avElencoInd($("iAc2"), t.acc);
    $("iN2").textContent = "Importi in € dei turni svolti (per il giorno scelto anche la stima). Notturno e assenza dalla residenza: ore sommate nel mese, frazioni oltre 30' a ora intera.";
    $("mHint").textContent = "Indennità del mese: tieni premuto il tasto Mese (o usa Indietro) per tornare agli orari. Importi e soglie nell'ingranaggio (Retributiva).";
  } else {
    const nRs = IVt.filter(x=>x.rs && x.a > d0Di(kP) && x.da < new Date(y, m, 1)).length;
    $("mRiep").innerHTML = (nLav ? `<b>${nLav}</b> ${nLav===1 ? "turno" : "turni"} · <b>${oreMin(Math.round(minTot))}</b> h programmate` : "Nessun turno in questo mese: caricali da Importa file (ingranaggio).") +
      (nFe ? ` · <b>${nFe}</b> ferie` : "") + (nAp ? ` · <b>${nAp}</b> ferie ap` : "") + (nMu ? ` · <b>${nMu}</b> mutua` : "") + (nPe ? ` · <b>${nPe}</b> ${nPe===1 ? "permesso" : "permessi"}` : "") + (nFs ? ` · <b>${nFs}</b> ${nFs===1 ? "recupero festivo" : "recuperi festivi"}` : "") + (nRs ? ` · <b>${nRs}</b> RS` : "");
    // (17/12) notti del mese col limite e giorni fuori regola
    const nNo = BLc.filter(x=>!x.ass && meseDi(x) === meseV && notturno(x)).length, G = impDi(kU).giorni || {}, gVs = [...new Set(VIO.filter(v=>v.g.startsWith(meseV)).map(v=>v.g))].sort(), gV = gVs.length;
    if (nNo) $("mRiep").insertAdjacentHTML("beforeend", ` · <b${G.nMese && nNo > G.nMese ? ' class="bad"' : ""}>${nNo}</b> ${nNo === 1 ? "notte" : "notti"}` + (G.nMese ? " su " + G.nMese : ""));
    if (gV) $("mRiep").insertAdjacentHTML("beforeend", ` · <b class="bad">${gV}</b> ${gV === 1 ? "giorno fuori regola" : "giorni fuori regola"} (${gVs.map(k=>+k.slice(8, 10)).join(", ")}): tocca il giorno per sapere quale regola`);
    $("mLeg").innerHTML = '<span><i style="background:#1c5f8c"></i>turno</span><span><i style="background:#2e2a7c"></i>turno notturno</span><span><i style="background:#4a5466"></i>' + ICO_SM.replace(' class="smI"', '') + 'smonto notte</span><span><i style="background:#1d6b3b"></i>' + ICO_FERIE.replace(' class="mu"', '') + 'ferie</span><span>' + ICO_MUTUA.replace(' class="mu"', '') + 'mutua</span><span>' + ICO_SOLE.replace(' class="mu"', '') + 'turno diurno</span><span>' + ICO_LUNA.replace(' class="mu"', '') + 'turno notturno</span><span><i style="background:#7a5712"></i>permesso</span><span><i style="background:#6e2f5c"></i>recupero festivo</span>' +
      (RIP.has("rs") ? '<span><i style="background:#2f8f4e"></i>RS riposo settimanale (≥ ' + numIt(impDi(kU).rsOre) + ' h, mai nei festivi)</span>' : '') + (RIP.has("rg") ? '<span><i style="background:#8fd6a3"></i>RG riposo giornaliero</span>' : '') + (RIP.has("rfr") ? '<span><i style="background:#8e44d6"></i>RFR</span>' : '') + '<span>' + ICO_FESTA.replace(' class="fe"', '') + 'festivo</span><span>' + ICO_PER + 'turno o riposo irregolare (tocca il giorno, o apri Report normativa)</span>';
    $("mHint").textContent = "Tocca un giorno per sceglierlo (il tasto Turno apre quello); tienilo premuto per modificare, inserire, copiare, incollare o eliminare il turno, segnare ferie, ferie dell'anno precedente (ferie ap), mutua, permesso o recupero festivo, o collegare due turni con un RFR. Per spostare un turno tienilo premuto e trascinalo su un altro giorno (sulle frecce del mese per cambiare mese) o sulla cassaforte, che compare in fondo, o sull'icona di FerroMercato in alto per chiedere un cambio. Tieni premuto il tasto Mese per le indennità del mese.";
  }
}
// pressione lunga (H, O): dopo 550 ms parte lunga(); un tocco breve fa tocco(). Il click che segue una pressione lunga viene ignorato.
function premiLungo(el, lunga, tocco){
  let tm = null, x0 = 0, y0 = 0, fatta = false;
  el.addEventListener("pointerdown", e=>{ fatta = false; x0 = e.clientX; y0 = e.clientY; clearTimeout(tm);
    tm = setTimeout(()=>{ fatta = true; try { navigator.vibrate && navigator.vibrate(30); } catch(_) {} lunga(e); }, 550); });
  el.addEventListener("pointermove", e=>{ if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clearTimeout(tm); });
  ["pointerup","pointercancel","pointerleave"].forEach(ev=>el.addEventListener(ev, ()=>clearTimeout(tm)));
  el.addEventListener("contextmenu", e=>e.preventDefault());
  el.addEventListener("click", e=>{ if (fatta) { e.preventDefault(); fatta = false; return; } if (tocco) tocco(e); });
}
// H: menu del giorno
function chiudiGio(){ const d = $("dGio"); if (d.close) d.close(); d.removeAttribute("open"); }
function vaiTurno(k, mod){ chiudiGio(); selMese = k; meseInd = false; location.hash = "turno"; carica(k); if (mod && !modifica) $("bMod").click(); }
// (23/12, Cesare) il turno sotto un'assenza si cancella (programmato, effettivo e 2° turno): non resta in memoria. Si recupera solo con Annulla subito dopo.
function setAssenza(k, tipo){ // ferie/mutua: il giorno vale INDS.oreAssenza ore (Cesare 13/12: 38/5 = 7,6 h)
  const g = dataDi(k), k2 = id2(g), {s} = giornoDati(g), i = giornoInfo(g), c = i && !i.assenza || !!giornoInfo(k2), d2 = giornoDati(k2);
  operaG([g], ()=>{
    if (tipo) { scriviG(g, {s: Object.assign(vuoto(g), {svuotato:true, assenza:tipo}), p:null}); if (d2.s || d2.p) scriviG(k2, null); return; }
    const t = Object.assign(vuoto(g), s && s.primaAssenza && s.primaAssenza.length ? clona(s) : {}); // assenze segnate prima del 23/12: il turno messo da parte allora torna
    t.seq = t.primaAssenza || []; delete t.primaAssenza; delete t.assenza; delete t.svuotato; scriviG(g, {s:t, p:clona(giornoDati(g).p)});
  }, tipo ? nomeAss(tipo) + ", " + giornoIt(g) + (c ? ": il turno è stato cancellato." : ".") : "Tolto: " + nomeAss(s.assenza).toLowerCase() + ", " + giornoIt(g) + ".", g);
}
// (15/12, Cesare) Elimina turno: il giorno resta vuoto (svuotato), il programmato non si cancella e torna con "Turno originale" in Modifica
function eliminaTurno(k){
  const usa = S && S.data === k;
  let T = usa ? S : null; if (!T) { try { T = JSON.parse(localStorage.getItem(KEY(k))||"null"); } catch(e) {} }
  if (!T && MD[k] && MD[k].s) T = JSON.parse(JSON.stringify(MD[k].s)); if (!T) T = vuoto(k);
  T.seq = []; T.svuotato = true; T.chiuso = false; delete T.rif;
  if (usa) { if (modifica) { modifica = false; base = null; sporco = false; } salva(); }
  else { T.aggiornato = new Date().toISOString(); try { localStorage.setItem(KEY(k), JSON.stringify(T)); } catch(e) {}
    if (db && !db.locale) db.collection("servizi").doc(k).set(JSON.parse(JSON.stringify(T))).catch(()=>{}); MD[k] = MD[k] || {}; MD[k].s = T; }
  chiudiGio(); rfrValidi(); msg("Turno eliminato. Se era programmato, lo riprendi con Costruisci turno e poi Turno originale."); renderTutto();
}
// (15/12, Cesare) permessi ex festività (art. 29 p. 4): 4 giorni l'anno
function permessiAnno(y){ let n = 0; for (let d = new Date(y, 0, 1); d.getFullYear() === y; d.setDate(d.getDate()+1)) { const i = giornoInfo(kDi(d)); if (i && i.assenza === "permesso") n++; } return n; }
function apriGiorno(k){
  selMese = k; if (!S || S.data !== k) carica(k); const info = giornoInfo(k), due = nTurno(k) === 2, smo = info ? null : smontoDi(k), L = $("dGioL"); L.textContent = "";
  $("dGioT").textContent = giornoIt(k);
  $("dGioN").textContent = info && info.assenza ? nomeAss(info.assenza) + (oreAss(info.assenza, k) ? " (" + oreMin(Math.round(oreAss(info.assenza, k)*60)) + " h)." : ".") : info ? "Turno " + (info.ini ? hm(info.ini) + "-" + hm(info.fin) : "") + (info.codice ? " · " + info.codice : "") + "." : smo ? "Smonto notte fino alle " + hm(smo.fin) + "." : "Nessun turno.";
  const voce = (t, sub, fn, cl) => { const b = document.createElement("button"); b.type = "button"; if (cl) b.className = cl; b.textContent = t; const s = document.createElement("small"); s.textContent = sub; b.append(s); b.addEventListener("click", fn); L.append(b); };
  if (info && !info.assenza && !due && dataDi(k) >= oggi()) voce("Metti su FerroMercato", "Chiedi ai colleghi un cambio: scegli la fascia da liberare e condividi nel gruppo", ()=>mkNuova(k)); // (19/12, Cesare)
  if (info && !info.assenza) voce("Copia turno", "Poi tieni premuto un altro giorno e scegli Incolla turno", ()=>copiaTurno(k));
  if (info && !info.assenza) voce("Copia in cassaforte", caPosti().length < CA_MAX ? "Il turno resta anche nel Mese (" + caPosti().length + " carte su " + CA_MAX + ")" : "Piena: " + CA_MAX + " posti su " + CA_MAX + ". Tocca per liberarne uno", ()=>caDaMese(k)); // (23/12, Cesare)
  if (APP && !(info && info.assenza)) { const sub = "Incolla " + APP.et + " (come programmato)";
    if (!info) voce("Incolla turno", sub, ()=>incolla(k));
    else { if (!due && !giornoInfo(id2(k))) voce("Incolla come secondo turno", sub + " come 2° turno di questo giorno", ()=>incolla(id2(k)));
      voce("Incolla al posto di questo turno", sub + "; il turno di questo giorno si perde", e=>{
        const bt = e.currentTarget; if (!bt.dataset.ok) { bt.dataset.ok = "1"; bt.firstChild.textContent = "Tocca di nuovo per incollare"; return; } incolla(k); }, "stop"); } }
  if (info && !info.assenza) voce("Modifica turno", "Apre " + (due ? "il 2° turno" : "il turno") + " di questo giorno in modifica", ()=>vaiTurno(k, true));
  if (!info) voce("Costruisci turno", "Apre questo giorno vuoto in modifica per scrivere le attività", ()=>vaiTurno(k, true));
  // (14/12, Cesare) secondo turno nello stesso giorno (RFR corto): stessa data, chiave data~2
  if (info && !info.assenza && !due && !giornoInfo(id2(k))) voce("Inserisci secondo turno", "Un altro turno che inizia in questo stesso giorno", ()=>vaiTurno(id2(k), true));
  if (due && info) voce("Elimina secondo turno", "Toglie il 2° turno di questo giorno", ()=>{ const x = Object.assign(vuoto(k), {svuotato:true, aggiornato:new Date().toISOString()});
    dbSicuro(()=>dbEliminati([["turno", KEY(k)], ["programmato", KEYP(k)]].filter(([, c])=>localStorage.getItem(c) != null).map(([t])=>[t, k]))); try { localStorage.removeItem(KEY(k)); localStorage.removeItem(KEYP(k)); } catch(e) {} if (db && !db.locale) db.collection("servizi").doc(k).set(x).catch(()=>{});
    MD[k] = {s:x}; if (S && S.data === k) { selMese = dataDi(k); carica(dataDi(k)); } chiudiGio(); rfrValidi(); msg("Secondo turno eliminato."); renderTutto(); }, "stop");
  if (info && info.assenza) voce("Togli " + nomeAss(info.assenza).toLowerCase(), (()=>{ const x = giornoDati(k); return x.p || x.s && (x.s.primaAssenza || []).length ? "Torna il turno di questo giorno" : "Il giorno resta vuoto"; })(), ()=>setAssenza(k, null), "stop");
  const canc = !due && (info && !info.assenza || giornoInfo(id2(k))) ? "; il turno di questo giorno si cancella" : "", assenza = (e, tipo) => { // (23/12) c'è un turno: secondo tocco, poi resta Annulla
    const bt = e.currentTarget; if (canc && !bt.dataset.ok) { bt.dataset.ok = "1"; bt.className = "stop"; bt.firstChild.textContent = nomeAss(tipo) + ": tocca di nuovo, il turno si cancella"; return; } setAssenza(k, tipo); };
  { const yy = dataDi(k).slice(0, 4), fv = (t, nome, x, tot) => { if (due || info && info.assenza === t) return; const u = ferUsate(yy, t); voce(nome, x + ": " + oreMin(Math.round(oreAss(t, k)*60)) + " h · " + (tot ? "già usati " + u + " di " + numIt(tot) + " nel " + yy + (u >= tot ? " (finiti)" : "") : "nessun residuo: si imposta in Anno › Ferie") + canc, e=>assenza(e, t)); };
    fv("ferie", "Ferie", "Giorno di ferie", ferDi(yy)); fv("ferieap", "Ferie anno precedente", "Residuo del " + (yy - 1) + ", sigla ferie ap", ferAp(yy)); }
  if (info && !info.assenza) { const lk = rfrDi(k); // (14/12, Cesare) RFR tra due turni, collegati a mano
    if (lk) voce("Scollega RFR", "Toglie il riposo fuori residenza tra " + giornoIt(lk[0]) + " e " + giornoIt(lk[1]), ()=>{ RFR = RFR.filter(x=>x!==lk); rfrSalva(); chiudiGio(); renderMese(); });
    else voce("Collega con RFR", "Poi tocca il secondo turno e tienilo premuto per confermare", ()=>{ rfrSel = k; rfrCand = null; chiudiGio(); renderMese(); }); }
  if (!due && !(info && info.assenza === "mutua")) voce("Mutua", "Giorno di malattia: " + oreMin(Math.round(oreAss("ferie", k)*60)) + " h" + canc, e=>assenza(e, "mutua"));
  if (!due && !(info && info.assenza === "permesso")) { const yy = +dataDi(k).slice(0,4), np = permessiAnno(yy);
    voce("Permesso", "Ex festività (art. 29 p. 4), giornata intera: " + oreMin(Math.round(oreAss("ferie", k)*60)) + " h · già usati " + np + " di " + impDi(yy + "-12-31").permAnno + " nel " + yy + (np >= impDi(yy + "-12-31").permAnno ? " (finiti)" : "") + canc, e=>assenza(e, "permesso")); }
  if (!due && !(info && info.assenza === "festivo")) voce("Recupero festivo", "Giornata di riposo a recupero di una festività (art. 29 p. 2): non è riposo settimanale e non conta ore" + canc, e=>assenza(e, "festivo"));
  if (info && !info.assenza && !due) voce("Elimina turno", "Toglie il turno di questo giorno; il programmato torna con Turno originale in Modifica", e=>{ // doppia conferma nel menu stesso (confirm() non va ovunque)
    const bt = e.currentTarget; if (!bt.dataset.ok) { bt.dataset.ok = "1"; bt.firstChild.textContent = "Tocca di nuovo per eliminare"; return; } eliminaTurno(k); }, "stop");
  renderMese(); const d = $("dGio"); if (d.showModal) d.showModal(); else d.setAttribute("open", "");
}
$("bGioX").addEventListener("click", chiudiGio);
// (16/12, Cesare) SPOSTA E COPIA I TURNI NEL MESE.
// Sposta: tieni premuto un turno (vibra) e trascinalo su un altro giorno; lasciato fermo si apre il menu del giorno come prima.
// Sulle frecce ‹ › del mese, tenendo il turno sopra un attimo, cambia mese. Il turno spostato tiene tutto (programmato, effettivo, RFR) con le date cambiate.
// Giorno di arrivo occupato: scelta tra secondo turno, scambio e sostituzione. Copia/Incolla dal menu del giorno: la copia è il turno programmato
// (gli orari effettivi non si copiano), senza RFR. Dopo ogni spostamento o incolla la banda "Annulla" rimette tutto com'era.

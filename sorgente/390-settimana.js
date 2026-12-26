var settV = null, ultimoToccoW = {k:null, t:0};
var LARGO = window.matchMedia ? matchMedia("(orientation: landscape)") : {matches:true};
var ORA_PX = 22; // altezza di un'ora nella Settimana: (19/12, Cesare) calcolata perché 00-24 stia tutto nello schermo
function lunDi(k){ const d = d0Di(k); return kPiu(dataDi(k), -((d.getDay() + 6) % 7)); }
function settIso(d){ const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - (d.getDay() + 6) % 7), g4 = new Date(t.getFullYear(), 0, 4);
  return 1 + Math.round(((t - g4)/864e5 - 3 + (g4.getDay() + 6) % 7)/7); }
function apriSett(k){ settV = lunDi(k); window.scrollTo({top:0}); if (location.hash !== "#settimana") location.hash = "settimana"; else renderSett(); }
function condottaDi(k){ // minuti di condotta (treno + accessorie sulla locomotiva): effettivi se il turno è concluso, altrimenti i programmati (dal kit quando c'è)
  const {s, p} = giornoDati(k), cond = g => g === "treno" || g === "loco";
  if (concT(s)) return s.seq.reduce((x, a)=>{ const i = D(a.inizio), f = D(a.fine); return x + (i && f && f > i && cond(gruppo(a.tipo)) ? (f - i)/M : 0); }, 0);
  if (!(s && s.seq && s.seq.length) && p && typeof p.condotta_effettiva === "number") return p.condotta_effettiva;
  const seq = s && s.seq && s.seq.length ? s.seq : !(s && s.svuotato) && p && p.attivita ? p.attivita.map(daProg) : [];
  return seq.reduce((x, a)=>x + (cond(gruppo(a.tipo)) ? (+a.dur || 0) : 0), 0);
}
function attivitaDi(k){ // attività del turno con i loro orari (effettivi se ci sono, altrimenti programmati)
  const {s, p} = giornoDati(k), seq = s && s.seq && s.seq.length ? s.seq : !(s && s.svuotato) && p && p.attivita ? p.attivita.map(daProg) : [];
  return seq.map(a=>{ const i = D(a.inizio) || D(a.p_ini), f = D(a.fine) || D(a.p_fine) || (i && a.dur ? new Date(i.getTime() + a.dur*M) : null); return {a, i, f}; }).filter(x=>x.i && x.f && x.f > x.i);
}
const NOME_BREVE = {treno:"Treno", loco:"Locomotiva", scorta:"Scorta", brief:"Briefing", attesa:"Attesa", pausa:"Pausa", auto:"Auto", vettura:"Vettura", aula:"Ufficio"};
function renderSett(){
  if (!settV) settV = lunDi(selMese || (S && S.data) || oggi());
  const k0 = settV, k6 = kPiu(k0, 6), w0 = d0Di(k0), w1 = d0Di(kPiu(k0, 7)), td = oggi(), ora = new Date();
  [k0, k6, kPiu(k0, -10), kPiu(k6, 10)].forEach(k=>caricaMeseDb(k.slice(0,7)));
  const a0 = d0Di(k0), z0 = d0Di(k6);
  $("wTit").textContent = "Settimana " + settIso(a0) + " · " + a0.getDate() + (a0.getMonth() !== z0.getMonth() ? " " + MESI[a0.getMonth()] : "") + (a0.getFullYear() !== z0.getFullYear() ? " " + a0.getFullYear() : "") + " – " + z0.getDate() + " " + MESI[z0.getMonth()] + " " + z0.getFullYear();
  const BL = blocchi(kPiu(k0, -10), kPiu(k6, 10)), IVt = intervalli(BL), IV = IVt.filter(x=>RIP.has(tipoRip(x)));
  const gr = $("wGr"); gr.textContent = ""; gr.append(document.createElement("div"));
  const giorni = Array.from({length:7}, (_, i)=>kPiu(k0, i)), selK = selMese && giorni.includes(dataDi(selMese)) ? selMese : null;
  function tocca(kk){ const t = frOraVera(), dop = ultimoToccoW.k === kk && t - ultimoToccoW.t < 450; ultimoToccoW = dop ? {k:null, t:0} : {k:kk, t};
    if (dop) { vaiTurno(kk); return; } selMese = kk; if (!S || S.data !== kk) carica(kk); else renderSett(); }
  // intestazioni: giorno, numero, icone come nel Mese
  giorni.forEach((k, i)=>{ const g0 = d0Di(k), g1 = d0Di(kPiu(k, 1)), fes = eFestivo(g0), ass = BL.find(b=>b.ass && b.k===k), tur = ass ? [] : BL.filter(b=>!b.ass && b.pIni >= g0 && b.pIni < g1);
    const h = document.createElement("button"); h.type = "button"; h.className = "wH" + (i===6 ? " dom" : "") + (fes ? " fes" : "") + (k===td ? " oggi" : "") + (selK && dataDi(selK)===k ? " sel" : "");
    h.innerHTML = `<span>${["Lun","Mar","Mer","Gio","Ven","Sab","Dom"][i]}</span><span class="n">${g0.getDate()}</span><span class="ic">${ass && ass.ass === "mutua" ? ICO_MUTUA : ass && eFerie(ass.ass) ? ICO_FERIE : ""}${tur.map(t=>notturno(t) ? ICO_LUNA : ICO_SOLE).join("")}${fes ? ICO_FESTA.replace('class="fe"', 'class="mu" style="color:#ffd24d"') : ""}</span>`;
    h.setAttribute("aria-label", giornoIt(k) + (fes ? ", festivo" : "")); h.addEventListener("click", ()=>tocca(k)); gr.append(h); });
  { const h0 = gr.querySelector(".wH"), top = gr.getBoundingClientRect().top + scrollY + (h0 ? h0.offsetHeight : 26), tabs = document.querySelector(".tabs");
    ORA_PX = Math.max(8, Math.min(28, (innerHeight - top - (tabs ? tabs.offsetHeight : 0) - 8)/24)); gr.style.setProperty("--wh", (24*ORA_PX) + "px"); }
  // asse delle ore
  const ax = document.createElement("div"); ax.className = "wAx"; for (let o = 0; o <= 24; o += 3) { const s = document.createElement("span"); s.textContent = pad(o); s.style.top = Math.min(98.5, Math.max(1.5, o/24*100)) + "%"; ax.append(s); } gr.append(ax);
  const pc = (t, g0) => ((t - g0)/864e5*100);
  const gLab = x => { if (x._wl != null) return x._wl; let best = 0; x._wl = -1; // etichetta del riposo nel giorno della settimana dove il tratto è più alto
    giorni.forEach(k=>{ const g0 = d0Di(k), g1 = d0Di(kPiu(k, 1)), w = Math.min(x.a, g1) - Math.max(x.da, g0); if (w > best) { best = w; x._wl = g0.getTime(); } }); return x._wl; };
  const nomeRip = x => x.rfr ? "RFR" : x.rs ? "RS" : "RG";
  giorni.forEach(k=>{ const g0 = d0Di(k), g1 = d0Di(kPiu(k, 1)), c = document.createElement("div"); c.className = "wC" + (selK && dataDi(selK)===k ? " sel" : ""); c.setAttribute("role", "img");
    let et = giornoIt(k); const ass = BL.find(b=>b.ass && b.k===k);
    if (ass) { const b = document.createElement("div"); b.className = "wB ass " + clAss(ass.ass); b.innerHTML = (ass.ass === "mutua" ? ICO_MUTUA : eFerie(ass.ass) ? ICO_FERIE : "") + "<b></b>" + (oreAss(ass.ass, k) ? "<small></small>" : "");
      b.querySelector("b").textContent = nomeAss(ass.ass); if (b.querySelector("small")) b.querySelector("small").textContent = oreMin(Math.round(oreAss(ass.ass, k)*60)) + " h"; c.append(b); et += ": " + nomeAss(ass.ass); }
    // riposi: fasce chiare dietro, con nome e ore dove il tratto è più alto
    IV.forEach(x=>{ const i = Math.max(x.da, g0), f = Math.min(x.a, g1); if (f <= i) return; const r = document.createElement("div"); r.className = "wR " + tipoRip(x);
      r.style.top = pc(i, g0) + "%"; r.style.height = pc(f, i) + "%";
      if (gLab(x) === g0.getTime() && (f - i)/3600000*ORA_PX >= 16) { r.innerHTML = `<b>${nomeRip(x)}</b><span>${oreIt(x.ore)}</span>`; r.title = nomeRip(x) + " " + hm(x.da) + " → " + hm(x.a); }
      c.append(r); if (gLab(x) === g0.getTime()) et += ", " + nomeRip(x) + " " + Math.round(x.ore) + " h"; });
    // turni: il pezzo del giorno (e lo smonto dopo la mezzanotte), con dentro le attività alla loro ora e le note
    BL.filter(b=>!b.ass && b.ini < g1 && b.fin > g0 && !(ass && b.ini < g0)).forEach(t=>{ /* (19/12) un giorno di assenza non mostra code di turni precedenti */ const i = new Date(Math.max(t.ini, g0)), f = new Date(Math.min(t.fin, g1)), su = t.ini < g0, giu = t.fin > g1, hPx = (f - i)/3600000*ORA_PX;
      const b = document.createElement("div"); b.className = "wB" + (notturno(t) ? " not" : "") + (su ? " su smo" : "") + (giu ? " giu" : "") + (selMese === t.k ? " sel" : ""); b.dataset.k = t.k;
      b.style.top = pc(i, g0) + "%"; b.style.height = Math.max(0.8, pc(f, i)) + "%"; if (t.codice) b.title = t.codice;
      // attività: tacca colorata a sinistra per tutta la loro durata, testo dove c'è posto
      let giuT = 0; const tes = document.createElement("div"); tes.className = "wT";
      if (su) { tes.innerHTML = ICO_SM + " fino " + hm(t.fin); tes.title = "Smonto notte"; giuT = 15; }
      else { tes.innerHTML = `<b>${hm(t.ini)}–${hm(t.fin)}</b>`; giuT = 15; if (t.codice && hPx >= 34) { const cd = document.createElement("span"); cd.className = "cd"; cd.textContent = t.codice.split(" - ")[0]; tes.append(cd); giuT = 28; } }
      if (hPx >= 13) b.append(tes);
      const etW = []; attivitaDi(t.k).forEach(({a, i: ai, f: af})=>{ const x0 = Math.max(ai, i), x1 = Math.min(af, f); if (x1 <= x0) return; const g = gruppo(a.tipo);
        const y = (x0 - i)/3600000*ORA_PX, h = (x1 - x0)/3600000*ORA_PX, tc = document.createElement("i"); tc.className = "wA"; tc.style.top = y + "px"; tc.style.height = h + "px"; tc.style.background = `var(${(GR[g]||GR.attesa)[1]})`; b.append(tc);
        const txt = nomeDi(a) + (a.note ? " · " + a.note : ""); // (19/12, Cesare) nome intero dell'attività, non abbreviato
        if (y >= giuT && y + 12 <= hPx && (h >= 10 || a.note)) { const l = document.createElement("span"); l.className = "wL" + (a.note ? " nota" : ""); l.style.top = y + "px"; l.textContent = txt; l.title = txt; b.append(l); etW.push([l, y]); giuT = y + 12; } });
      etW.forEach(([l, y], n)=>{ l.style.maxHeight = Math.max(12, Math.floor(((etW[n+1] ? etW[n+1][1] : hPx) - y)/12)*12) + "px"; }); // (19/12, Cesare) nome intero: va a capo fin dove c'è posto
      c.append(b); et += su ? ", smonto notte fino alle " + hm(t.fin) : ", turno " + hm(t.ini) + "-" + hm(t.fin) + (giu ? " (finisce il giorno dopo)" : ""); });
    if (ora >= g0 && ora < g1) { const l = document.createElement("div"); l.className = "wOra"; l.style.top = pc(ora, g0) + "%"; c.append(l); }
    c.setAttribute("aria-label", et);
    premiLungo(c, e=>{ const b = e && e.target && e.target.closest && e.target.closest(".wB[data-k]"); apriGiorno(b ? b.dataset.k : k); },
      e=>{ const b = e && e.target && e.target.closest && e.target.closest(".wB[data-k]"); tocca(b ? b.dataset.k : k); });
    gr.append(c); });
  // giorno scelto
  $("wSel").innerHTML = ""; if (selK) { const iS = giornoInfo(selK), sS = !iS ? smontoDi(dataDi(selK)) : null, b = document.createElement("b"); b.textContent = giornoIt(selK);
    $("wSel").append(b, document.createTextNode(": " + (iS && iS.assenza ? nomeAss(iS.assenza) : iS ? "turno " + (iS.ini ? hm(iS.ini) + "-" + hm(iS.fin) : "") + (iS.codice ? " · " + iS.codice : "") + ". Due tocchi lo aprono." + ((bloccoDi(selK) || {}).dubbio ? " Orari effettivi oltre 24 h (attività rimasta aperta?): qui valgono i programmati, correggili nel turno." : "") : sS ? "smonto notte fino alle " + hm(sS.fin) : "nessun turno"))); }
  // statistiche della settimana (come il Mese)
  const tw = BL.filter(b=>!b.ass && b.pIni >= w0 && b.pIni < w1), minLav = tw.reduce((x, b)=>x + (b.fin - b.ini)/M, 0), minCond = tw.reduce((x, b)=>x + condottaDi(b.k), 0);
  const rs = IVt.filter(x=>x.rs && x.a > w0 && x.da < w1), oreRs = rs.reduce((x, r)=>x + (Math.min(r.a, w1) - Math.max(r.da, w0))/3600000, 0), nNot = tw.filter(notturno).length;
  const nA = {}; giorni.forEach(k=>{ const b = BL.find(x=>x.ass && x.k===k); if (b) nA[b.ass] = (nA[b.ass]||0) + 1; });
  $("wRiep").innerHTML = (tw.length ? `<b>${tw.length}</b> ${tw.length===1 ? "turno" : "turni"}` + (nNot ? ` (<b>${nNot}</b> ${nNot===1 ? "notturno" : "notturni"})` : "") : "Nessun turno in questa settimana") +
    Object.entries(nA).map(([t, n])=>` · <b>${n}</b> ${nomeAss(t).toLowerCase()}`).join("") + (rs.length ? ` · <b>${rs.length}</b> RS` : "") + (tw.some(b=>!b.conc) ? ' <span class="wPr">(turni non conclusi: orari programmati)</span>' : "");
  $("wTot").innerHTML = `<div>Ore lavorate<b>${oreMin(Math.round(minLav))}</b></div><div>Condotta<b>${oreMin(Math.round(minCond))}</b></div><div>Ore di RS<b>${oreIt(oreRs)}</b></div>`;
  $("wHint").textContent = "Tocca un giorno per sceglierlo (due tocchi aprono il turno), tienilo premuto per il menu del giorno. Scorri per cambiare settimana; Indietro, o il telefono in verticale, torna al Mese.";
}
const cambiaSett = d => { settV = kPiu(settV || lunDi(oggi()), 7*d); renderSett(); };
$("wPrev").addEventListener("click", ()=>cambiaSett(-1)); $("wNext").addEventListener("click", ()=>cambiaSett(1));
$("wOggi").addEventListener("click", ()=>{ settV = lunDi(oggi()); renderSett(); });
swipe($("vW"), d=>cambiaSett(d));
// girando il telefono: in verticale la Settimana torna al Mese; Mese e Settimana si ridisegnano per riempire lo schermo
if (LARGO.addEventListener) LARGO.addEventListener("change", ()=>{ if (!LARGO.matches && location.hash === "#settimana") { if (settV) meseV = settV.slice(0,7); location.replace(location.pathname + location.search + "#mese"); } });
{ let tmR = null; addEventListener("resize", ()=>{ clearTimeout(tmR); tmR = setTimeout(()=>{ if (location.hash === "#mese" || location.hash === "#settimana") renderTutto(); }, 150); }); }
// (19/12, Cesare) Mese a tutto schermo: le caselle si allungano fino alla barra in basso (in orizzontale restano almeno alte come prima e si scorre)
function riempiMese(gr, righe){
  const celle = [...gr.querySelectorAll(".mG")]; celle.forEach(c=>{ c.style.minHeight = ""; }); if (!celle.length || !righe) return;
  const top = gr.getBoundingClientRect().top + scrollY, wd = gr.querySelector(".wd"), tabs = document.querySelector(".tabs"), gap = parseFloat(getComputedStyle(gr).rowGap) || 4;
  const disp = innerHeight - top - (wd ? wd.offsetHeight + gap : 0) - (tabs ? tabs.offsetHeight : 0) - 10, per = Math.floor((disp - gap*(righe - 1))/righe);
  const min = parseFloat(getComputedStyle(celle.find(c=>!c.classList.contains("fuori")) || celle[0]).minHeight) || 0;
  if (per > min) celle.forEach(c=>{ c.style.minHeight = per + "px"; });
}
// (14/12, Cesare) SCHEDA ANNO (tasto a sinistra di Mese). Tocco: 12 mesi con le ore lavorate, servizi notturni cumulati
// con proiezione e limite (rosso), ore di riposo settimanale cumulate con proiezione e obiettivo (verde), contatore RS. Pressione lunga: "Indennità anno".
// Sempre anno solare (1/1-31/12). Fatti = turni conclusi o già passati; programmati = quelli futuri già caricati; proiezione = stesso ritmo dal primo dato dell'anno.

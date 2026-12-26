var annoV = null, annoInd = false;
function grafico(el, o){ // o: {y, punti:[{t, v, fatto}], lim, col, etLim, u}
  const W = 340, H = 190, L = 34, R = 10, T = 12, B = 22, x0 = new Date(o.y, 0, 1), x1 = new Date(o.y + 1, 0, 1);
  const X = t => L + (t - x0)/(x1 - x0)*(W - L - R);
  const P = o.punti, ult = P.length ? P[P.length-1] : null, inizio = o.da;
  let proj = null, rate = 0;
  if (ult && inizio && ult.t - inizio >= 14*864e5 && ult.t < x1) { rate = ult.v/(ult.t - inizio); proj = ult.v + rate*(x1 - ult.t); }
  const yMax = Math.max(o.lim || 0, proj || 0, ult ? ult.v : 0, 1)*1.1, Y = v => T + (1 - v/yMax)*(H - T - B);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.aria}">`;
  for (let mm = 0; mm < 12; mm++) { const t = new Date(o.y, mm, 1), xx = X(t); s += `<text x="${xx + (X(new Date(o.y, mm+1, 1)) - xx)/2}" y="${H-6}" fill="#93a097" font-size="10" text-anchor="middle">${"GFMAMGLASOND"[mm]}</text>`; }
  const passo = [1,2,5,10,20,25,50,100,200,250,500,1000,2000].find(p=>yMax/p <= 3) || 5000; // (15/12) meno righe: al massimo 3-4
  for (let v = 0; v <= yMax; v += passo) s += `<line x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}" stroke="#93a097" stroke-opacity=".18"/><text x="${L-4}" y="${Y(v)+3.5}" fill="#93a097" font-size="10" text-anchor="end">${v.toLocaleString("it-IT")}</text>`;
  if (o.lim) s += `<line x1="${L}" y1="${Y(o.lim)}" x2="${W-R}" y2="${Y(o.lim)}" stroke="${o.col}" stroke-width="2"/><text x="${L+4}" y="${Y(o.lim)-4}" fill="${o.col}" font-size="11" font-weight="700">${o.etLim}</text>`;
  const linea = (pp, stile) => pp.length > 1 ? `<polyline fill="none" points="${pp.map(p=>X(p.t).toFixed(1) + "," + Y(p.v).toFixed(1)).join(" ")}" ${stile}/>` : "";
  const scala = pp => { const out = []; pp.forEach((p, i)=>{ if (i) out.push({t:p.t, v:pp[i-1].v}); out.push(p); }); return out; }; // a gradini
  const base = inizio ? [{t:inizio, v:0}] : [], fatti = base.concat(P.filter(p=>p.fatto)), lf = fatti.length ? fatti[fatti.length-1] : null;
  s += linea(scala(fatti), 'stroke="#ffc400" stroke-width="2.4"');
  if (P.some(p=>!p.fatto)) s += linea(scala((lf ? [lf] : base).concat(P.filter(p=>!p.fatto))), 'stroke="#ffc400" stroke-width="2" stroke-dasharray="5 4" opacity=".75"');
  if (proj != null) s += linea([ult, {t:x1, v:proj}], 'stroke="#cfd6cc" stroke-width="1.6" stroke-dasharray="2 4"');
  const ora = new Date(); if (ora >= x0 && ora < x1) s += `<line x1="${X(ora)}" y1="${T}" x2="${X(ora)}" y2="${H-B}" stroke="#93a097" stroke-dasharray="1 3"/>`;
  s += "</svg>"; el.innerHTML = s;
  // (15/12, Cesare) G6: tocca o trascina sul grafico per leggere il valore in quel giorno
  const fmt = o.fmt || (v=>Math.round(v).toLocaleString("it-IT")), PS = P.slice().sort((a,b)=>a.t-b.t), svg = el.querySelector("svg");
  const tip = document.createElement("div"), cur = document.createElement("div"); tip.className = "gTip"; cur.className = "gCur"; tip.hidden = cur.hidden = true; el.append(cur, tip);
  const leggi = ev => { const r = svg.getBoundingClientRect(), xs = (ev.clientX - r.left)/r.width*W; if (xs < L - 4 || xs > W - R + 4) return;
    const t = new Date(x0.getTime() + Math.min(1, Math.max(0, (xs - L)/(W - L - R)))*(x1 - x0)); let v = 0, f = true, txt;
    for (const p of PS) { if (p.t <= t) { v = p.v; f = p.fatto; } else break; }
    if (ult && t > ult.t && proj != null) txt = fmt(ult.v + rate*(t - ult.t)) + " in proiezione"; else txt = fmt(v) + (PS.length && !f ? " con i programmati" : "");
    tip.innerHTML = `<b>${dataBreve(t)}</b> ` + txt; const px = X(t)/W*r.width; cur.style.left = px + "px"; cur.style.height = ((H - B - T)/H*r.height) + "px"; tip.style.left = "0"; tip.hidden = cur.hidden = false;
    const m = tip.offsetWidth/2; tip.style.left = Math.max(m, Math.min(r.width - m, px)) + "px"; };
  let giu = false; svg.addEventListener("pointerdown", e=>{ giu = true; leggi(e); }); svg.addEventListener("pointermove", e=>{ if (giu || e.pointerType === "mouse") leggi(e); });
  addEventListener("pointerup", ()=>{ giu = false; }); svg.addEventListener("pointerleave", e=>{ if (e.pointerType === "mouse") tip.hidden = cur.hidden = true; });
  // quando si passa la linea (reale, programmata o in proiezione)
  let quando = null, come = "";
  const pas = P.find(p=>p.v >= o.lim); if (o.lim && pas) { quando = pas.t; come = pas.fatto ? "fatto" : "prog"; }
  else if (o.lim && proj != null && proj >= o.lim && rate > 0) { quando = new Date(ult.t.getTime() + (o.lim - ult.v)/rate); come = "proiez"; }
  const anno = rate && inizio && inizio - x0 > 14*864e5 ? rate*(x1 - x0) : null; // dati solo da metà anno: a quel ritmo, su un anno intero
  return {proj, quando, come, ult, anno};
}
const dataBreve = d => pad(d.getDate()) + "/" + pad(d.getMonth()+1);
// dati solo da una parte dell'anno: il giudizio si dà sul ritmo esteso a un anno intero (sopra il limite = rosso; obiettivo raggiunto = verde)
const suAnno = (r, f, lim, obiettivo) => r.anno == null ? "" : " A questo ritmo, su un anno intero: <span class=\"" + ((r.anno >= lim) === !!obiettivo ? "good" : "bad") + "\"><b>" + f(r.anno) + "</b></span>.";
function renderAnno(){
  if (!annoV) annoV = (S && S.data || oggi()).slice(0,4);
  const y = +annoV, kP = y + "-01-01", kU = y + "-12-31", ora = new Date(); $("yTit").textContent = y;
  for (let mm = 1; mm <= 12; mm++) caricaMeseDb(y + "-" + pad(mm));
  $("yOrari").hidden = annoInd; $("yInd").hidden = !annoInd;
  const gr = $("yGr"), mi = $("yMI"); gr.textContent = ""; mi.textContent = "";
  const curM = oggi().slice(0,7);
  if (annoInd) { // INDENNITÀ ANNO: somma delle indennità mensili
    const tot = {v:zeroV(), tot:0, ticket:0, n:0}, mesi = []; let max = 0;
    for (let mm = 1; mm <= 12; mm++) { const r = indMese(y + "-" + pad(mm)).tot; mesi.push(r); max = Math.max(max, r.tot); tot.tot += r.tot; tot.ticket += r.ticket; tot.n += r.n; VOCI.forEach(([k])=>{ tot.v[k] += r.v[k]; }); if (r.v.accordi) tot.v.accordi = (tot.v.accordi || 0) + r.v.accordi; }
    Object.keys(tot.v).forEach(k=>{ tot.v[k] = r2(tot.v[k]); });
    mesi.forEach((r, i)=>{ const b = document.createElement("button"); b.type = "button"; b.className = "yM" + (y + "-" + pad(i+1) === curM ? " cur" : "");
      b.innerHTML = `<span class="ym">${MESI[i].slice(0,3)}</span><span class="yh">${r.tot ? Math.round(r.tot).toLocaleString("it-IT") + " €" : "—"}</span><span class="yp">${r.n ? r.n + (r.n===1 ? " turno" : " turni") : ""}</span><span class="yb"><i style="width:${max ? r.tot/max*100 : 0}%;background:#4cb782"></i></span>`;
      b.addEventListener("click", ()=>{ meseV = y + "-" + pad(i+1); meseInd = true; location.hash = "mese"; }); mi.append(b); });
    $("iL3").textContent = "Anno " + y; $("iT3").textContent = eur(tot.tot); $("iS3").textContent = tot.n ? tot.n + (tot.n===1 ? " turno svolto" : " turni svolti") : "Nessun turno svolto in quest'anno";
    barre($("iB3"), tot, {}, 0); $("iK3").textContent = tot.n ? "Più ticket " + eur(tot.ticket) + " (non entra nel netto)." : "";
    $("yHint").textContent = "Tieni premuto il tasto Anno (o usa Indietro) per tornare alle ore. Scorri a destra o a sinistra per cambiare anno.";
    return; }
  const BL = blocchi(kPiu(kP, -10), kPiu(kU, 10)), x0 = new Date(y, 0, 1), x1 = new Date(y + 1, 0, 1);
  // 12 mesi: ore lavorate (fatte) e programmate
  const oreM = Array.from({length:12}, ()=>({f:0, p:0, n:0, ass:0}));
  BL.forEach(b=>{ if (!b.k.startsWith(annoV)) return; const q = oreM[+b.k.slice(5,7) - 1]; if (b.ass) { q.ass++; return; } q.n++;
    const h = (b.fin - b.ini)/3600000; if (b.conc || b.fin <= ora) q.f += h; else q.p += h; });
  const maxH = Math.max(1, ...oreM.map(q=>q.f + q.p)); let totF = 0, totP = 0, totN = 0;
  // (17/12) giorni fuori regola (controlli su più giorni) e servizi notturni di ogni mese
  const VY = controlli(blocchiCtl(kPiu(kP, -21), kPiu(kU, 21))), vM = Array.from({length:12}, (_, i)=>new Set(VY.filter(v=>v.g.startsWith(y + "-" + pad(i+1))).map(v=>v.g)).size);
  oreM.forEach((q, i)=>{ totF += q.f; totP += q.p; totN += q.n; const b = document.createElement("button"); b.type = "button"; b.className = "yM" + (y + "-" + pad(i+1) === curM ? " cur" : "");
    if (vM[i]) b.classList.add("vio");
    b.innerHTML = `<span class="ym">${MESI[i].slice(0,3)}</span><span class="yh">${q.f || q.p ? oreMin(Math.round((q.f + q.p)*60)) : "—"}</span><span class="yp">${q.p && q.f ? oreMin(Math.round(q.f*60)) + " fatte" : q.p ? "programmate" : q.n ? q.n + (q.n===1 ? " turno" : " turni") : ""}${q.ass ? " · " + q.ass + " ass." : ""}${vM[i] ? ` · <span class="yv">${vM[i]} fuori regola</span>` : ""}</span><span class="yb"><i style="width:${q.f/maxH*100}%;background:#2E6FB7"></i><i style="width:${q.p/maxH*100}%;background:#8FB8E0;opacity:.6"></i></span>`;
    b.setAttribute("aria-label", MESI[i] + ": " + oreMin(Math.round(q.f*60)) + " ore fatte, " + oreMin(Math.round(q.p*60)) + " programmate");
    b.addEventListener("click", ()=>{ meseV = y + "-" + pad(i+1); meseInd = false; location.hash = "mese"; }); gr.append(b); });
  $("yRiep").innerHTML = totN ? `<b>${totN}</b> turni · <b>${oreMin(Math.round(totF*60))}</b> h lavorate` + (totP ? ` · <b>${oreMin(Math.round(totP*60))}</b> h programmate` : "") : "Nessun turno in quest'anno.";
  const primoDato = BL.find(b=>b.ini >= x0 && b.ini < x1), da = primoDato ? d0Di(kDi(primoDato.ini)) : null, notaDa = da && (da - x0) > 864e5 ? " Dati dal " + dataBreve(da) + ": la proiezione segue il ritmo da lì." : "";
  const IA = impDi(y + "-12-31"); // limiti dell'anno: quelli in vigore a fine anno
  // servizi notturni cumulati
  let cn = 0; const pn = BL.filter(b=>b.ini >= x0 && b.ini < x1 && notturno(b)).map(b=>({t:b.ini, v:++cn, fatto: b.conc || b.fin <= ora}));
  const rn = grafico($("yNotti"), {y, punti:pn, da, lim:IA.nottiAnno, col:"#e2231a", etLim:"Limite " + IA.nottiAnno, aria:"Servizi notturni cumulati"});
  const nf = pn.filter(p=>p.fatto).length, pN = document.createElement("p");
  pN.innerHTML = `<b>${cn}</b> su ${IA.nottiAnno}` + (cn - nf ? ` (${cn - nf} programmati)` : "") + (rn.proj != null ? ` · al 31/12 circa <b>${Math.round(rn.proj)}</b>.` : ".") +
    (rn.quando ? ` <span class="bad">${rn.come === "fatto" ? "Limite superato il " : rn.come === "prog" ? "Limite superato dal programmato il " : "Lo supereresti verso il "}${dataBreve(rn.quando)}.</span>` : cn && rn.anno == null ? ' <span class="good">Entro il limite.</span>' : "") + suAnno(rn, v=>Math.round(v), IA.nottiAnno, false);
  $("yNotti").append(pN);
  { const nMd = i => (impDi(kDi(new Date(y, i + 1, 0))).giorni || {}).nMese, nM = nMd(11), row = document.createElement("div"); row.className = "yNM"; row.setAttribute("aria-label", "Servizi notturni per mese" + (nM ? ", massimo " + nM : ""));
    for (let i = 0; i < 12; i++) { const c = BL.filter(b=>!b.ass && b.k.startsWith(y + "-" + pad(i+1)) && notturno(b)).length, sp = document.createElement("span");
      if (nMd(i) && c > nMd(i)) sp.className = "sup"; sp.innerHTML = `<b>${c || "·"}</b>${MESI[i].slice(0,1).toUpperCase()}`; sp.title = MESI[i] + ": " + c + (nMd(i) ? " su " + nMd(i) : ""); row.append(sp); }
    const pm = document.createElement("p"); pm.innerHTML = "Per mese" + (nM ? ": massimo <b>" + nM + "</b>" : "") + " (Normativa › Riposi e notti tra più giorni)."; $("yNotti").append(row, pm); }
  // riposi settimanali: ore cumulate (ogni RS conta quando finisce; si tiene solo la parte dentro l'anno)
  const rs = intervalli(BL).filter(x=>x.rs && x.a > x0 && x.da < x1); let cr = 0;
  const pr = rs.map(x=>{ const h = (Math.min(x.a, x1) - Math.max(x.da, x0))/3600000; cr += h; return {t: x.a < x1 ? x.a : new Date(x1 - 1), v:cr, fatto: x.a <= ora}; });
  const rr = grafico($("yRs"), {y, punti:pr, da, fmt:oreIt, lim:IA.rsAnno, col:"#2e9b57", etLim:"Obiettivo " + IA.rsAnno.toLocaleString("it-IT") + " h", aria:"Ore di riposo settimanale cumulate"});
  const rf = rs.filter(x=>x.a <= ora);
  $("yRsN").innerHTML = `<b>${rs.length}</b> RS · <b>${oreIt(cr)}</b> di riposo settimanale` + (rs.length ? ` <span style="color:var(--mut)">(${rf.length} fatti, ${rs.length - rf.length} programmati; soglia ${numIt(IA.rsOre)} h)</span>` : "");
  const pR = document.createElement("p");
  pR.innerHTML = (rr.proj != null ? `Al 31/12 circa <b>${oreIt(rr.proj)}</b>.` : "") +
    (rr.quando ? ` <span class="good">${rr.come === "proiez" ? "Lo raggiungeresti verso il " : "Raggiunto il "}${dataBreve(rr.quando)}.</span>` : rr.proj != null && rr.anno == null ? ` <span class="bad">Non raggiunto: mancherebbero ${oreIt(IA.rsAnno - rr.proj)}.</span>` : "") + suAnno(rr, oreIt, IA.rsAnno, true) + notaDa;
  $("yRs").append(pR);
  // (15/12, Cesare) contatore ferie e permessi (ex festività): usati e rimasti nell'anno. "Usati" = giorni segnati, anche quelli futuri già messi.
  const fp = {ferie:{f:0, p:0}, ferieap:{f:0, p:0}, permesso:{f:0, p:0}}, oggiK = oggi();
  for (let k = kP; k <= kU; k = kPiu(k, 1)) { const i = giornoInfo(k); if (i && fp[i.assenza]) fp[i.assenza][k <= oggiK ? "f" : "p"]++; }
  $("yFP").innerHTML = [["ferie", "Ferie", ferDi(y)], ["ferieap", "Ferie anno precedente", ferAp(y)], ["permesso", "Permessi ex festività", IA.permAnno]].map(([t, nome, tot])=>{ const u = fp[t].f + fp[t].p, r = tot - u;
    return `<div><div class="fpT">${nome}</div><div class="fpN${r < 0 ? " bad" : ""}">${r < 0 ? "−" + numIt(-r) : numIt(r)}</div><div>${r < 0 ? "oltre i " + numIt(tot) + " spettanti" : r === 1 ? "rimasto di " + numIt(tot) : "rimasti di " + numIt(tot)}</div>` +
      `<div>usati <b>${u}</b>${fp[t].p ? " (" + fp[t].f + " fatti, " + fp[t].p + " già segnati)" : ""}</div></div>`; }).join("");
  $("bFer").textContent = "Imposta ferie " + y;
  $("yHint").textContent = "Tocca un mese per aprirlo, un grafico per leggerne i valori. Scorri per cambiare anno; tieni premuto Anno per le indennità.";
}
let ferY = "";
function apriFer(y, err){ ferY = String(y); const C = $("dFerC"), v = [["ferG", "Giorni di ferie spettanti nel " + y, "CCNL art. 30: minimo 20 (24 su 6 giorni a settimana), oltre 8 anni di servizio 25 (29)", ferAnno(y).giorni, NORM_BASE.ferieAnno], ["ferA", "Residuo del " + (y - 1), "Nel Mese: ferie ap. Di norma si usano entro il 30/09/" + y, ferAnno(y).ap, ferResto(y)]];
  if (!err) { $("dFerT").textContent = "Ferie " + y; C.innerHTML = ""; const box = document.createElement("div"); box.className = "sI";
    for (const [id, et, nota, x, base] of v) { const r = document.createElement("div"); r.className = "r"; const l = document.createElement("label"); l.htmlFor = id; l.textContent = et; const s = document.createElement("small"); s.textContent = nota; l.append(s);
      const i = document.createElement("input"); i.id = id; i.type = "text"; i.inputMode = "decimal"; i.placeholder = numIt(base); i.value = ferOk(x) ? numIt(x) : ""; const u = document.createElement("span"); u.className = "u"; u.textContent = "gg"; r.append(l, i, u); box.append(r); }
    const n = document.createElement("p"); n.className = "iNota"; n.textContent = "Valgono solo per il " + y + " e solo per te: i Dati base non li cambiano. Se lasci vuoto vale il numero in grigio: il minimo del CCNL e il residuo calcolato dai giorni segnati nel " + (y - 1) + "."; C.append(box, n); }
  C.querySelectorAll(".err").forEach(e=>e.remove()); if (err) { const e = document.createElement("p"); e.className = "err"; e.setAttribute("role", "alert"); e.textContent = err; C.append(e); } apriDlg($("dFer")); }
function salvaFer(){ const val = id => { const t = $(id).value.trim().replace(",", "."); return t === "" ? null : Number(t); }, g = val("ferG"), a = val("ferA"), ok = v => v === null || ferOk(v) && Number.isInteger(v*2);
  if (!ok(g) || !ok(a)) return apriFer(ferY, "Scrivi un numero di giorni da 0 a 99, anche con mezza giornata (es. 22,5).");
  const f = clona(FER || {versione:1, anni:{}}), o = Object.assign({}, f.anni[ferY], {aggiornato:new Date().toISOString()}); if (g === null) delete o.giorni; else o.giorni = g; if (a === null) delete o.ap; else o.ap = a; f.anni[ferY] = o;
  if (!ferScrivi(f)) return apriFer(ferY, "Memoria dell'app piena: non è cambiato niente."); $("dFer").close(); renderAnno(); msg("Ferie " + ferY + " salvate."); }
$("bFer").addEventListener("click", ()=>apriFer(annoV)); $("bFerX").addEventListener("click", ()=>$("dFer").close()); $("bFerOk").addEventListener("click", salvaFer);
const cambiaAnno = d => { annoV = String((+annoV || new Date().getFullYear()) + d); renderAnno(); };
$("yPrev").addEventListener("click", ()=>cambiaAnno(-1)); $("yNext").addEventListener("click", ()=>cambiaAnno(1));
$("yOggi").addEventListener("click", ()=>{ annoV = oggi().slice(0,4); renderAnno(); });
// tasto Anno: tocco = ore, pressione lunga = Indennità anno (come il tasto Mese)
premiLungo($("tY"), ()=>{ annoInd = !(location.hash === "#anno" && annoInd); annoV = (S && S.data || oggi()).slice(0,4); if (location.hash !== "#anno") location.hash = "anno"; else renderTutto(); },
  ()=>{ annoInd = false; annoV = (S && S.data || oggi()).slice(0,4); if (location.hash === "#anno") renderTutto(); });
// tasto Turno: pressione lunga = Indennità turno (stessa scheda di prima, Cesare 14/12); un'altra pressione lunga torna al turno
premiLungo($("tT"), ()=>{ location.hash = location.hash === "#indennita" ? "turno" : "indennita"; }, null);
premiLungo($("tS"), ()=>{ tastoMk = !tastoMk; try { localStorage.setItem("turno.tastoSonno", tastoMk ? "mercato" : "sonno"); } catch(e) {} tastoSonno(); const v = location.hash; $("tS").classList.toggle("on", v === (tastoMk ? "#mercato" : "#sonno")); if (v === "#mercato") $("tM").classList.toggle("on", !tastoMk); }, null);
// scorrere col dito: Anno cambia anno; Turno e Indennità turno cambiano giorno (Cesare 14/12; la casella data in alto resta)
// (15/12, Cesare) G7: la scheda entra con una transizione leggera dal lato verso cui si scorre
function anima(el, d){ if (!el) return; el.classList.remove("entraD", "entraS"); void el.offsetWidth; el.classList.add(d > 0 ? "entraD" : "entraS"); }
document.addEventListener("animationend", e=>e.target.classList.remove("entraD", "entraS"));
function swipe(el, fn, salta, chi){ let x0 = null, y0 = null;
  el.addEventListener("touchstart", e=>{ if (e.touches.length !== 1 || (salta && salta(e))) { x0 = null; return; } const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, {passive:true});
  el.addEventListener("touchend", e=>{ if (x0 == null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5*Math.abs(dy)) { fn(dx < 0 ? 1 : -1); anima(chi ? chi() : el, dx < 0 ? 1 : -1); } }, {passive:true});
  el.addEventListener("touchcancel", ()=>{ x0 = null; }, {passive:true}); }
swipe($("vY"), d=>cambiaAnno(d), e=>!!e.target.closest(".graf svg"));
function cambiaGiorno(d){ if (!S || !S.data || S.cassa) return; // (14/12) con due turni nello stesso giorno lo swipe passa anche dal 1° al 2° turno
  const c = S.data, ha2 = k => !!giornoInfo(id2(k)); let k;
  if (d > 0) k = nTurno(c) === 1 && ha2(c) ? id2(c) : kPiu(dataDi(c), 1);
  else { if (nTurno(c) === 2) k = dataDi(c); else { const p = kPiu(c, -1); k = ha2(p) ? id2(p) : p; } }
  selMese = k; msg(""); carica(k); window.scrollTo({top:0}); }
const noSwipe = e => modifica || drag || calDrag || regolando || !!e.target.closest(".blk,.bm,.ins,.man,input,select,textarea,.slitta,details[open]");
// (22/12, Cesare) "lo swipe tra turni non fa nulla": partiva solo sull'elenco delle attività. Ora vale su tutta la scheda Turno (testata, striscia, limiti, mappa piccola, pannello, spazio vuoto), tranne la barra in basso e i tasti di servizio
swipe(document, cambiaGiorno, e=>$("vT").hidden || !!document.querySelector("dialog[open]") || !(e.target instanceof Element) || !!e.target.closest(".tabs,.dock,#simB,dialog") || noSwipe(e), ()=>$("vT")); swipe($("vI"), cambiaGiorno, e=>!!e.target.closest("select,input"));

const scarto = (ef, pr) => ef && pr && Math.abs(ef - pr) < 12*3600000 ? Math.round((ef - pr)/60000) : null;
let modifica = false; // i comandi di modifica (+, ✕, Sposta, durata) compaiono solo con "Modifica turno"
// (25/12, Cesare) IL TURNO COME UNA LINEA DELLA METROPOLITANA. Ogni attività ha le sue due fermate, inizio e fine, vicine tra loro; Inizio e Fine servizio sono i capolinea.
// (26/12, Cesare: "i pallini della stessa attività devono essere vicini fra loro") niente fermata in comune tra due attività: lo spazio più largo sta tra una e l'altra.
// Il disco giallo segue solo gli orari (parte trascorsa dell'attività in corso), mai il GPS.
let metroP = null; // ultima posizione disegnata, per far scorrere il disco invece di farlo saltare
const mtDiv = (cl, p) => { const d = document.createElement("div"); d.className = cl; if (p) p.append(d); return d; };
function fermataDi(o){ // o = {d, tipo: "ef" | "st" | "", p, nome, nuova, ok, term}
  const f = mtDiv("mtF" + (o.ok ? " ok" : "") + (o.term ? " term" : "")), t = document.createElement("span"), n = document.createElement("span"), pal = document.createElement("span");
  t.className = "mtFT " + o.tipo; t.textContent = o.d ? hm(o.d) : "--:--"; t.title = o.tipo === "ef" ? "Orario effettivo" : o.tipo === "st" ? "Orario previsto" : "Orario programmato";
  const s = o.tipo ? scarto(o.d, o.p) : null; if (s != null) { const m = document.createElement("small"), i = document.createElement("i"); m.title = "Programmato e scarto"; i.className = s > 0 ? "rit" : "ant"; i.textContent = (s > 0 ? "+" : s < 0 ? "−" : "") + Math.abs(s) + "'"; m.append(hm(o.p) + " ", i); t.append(m); }
  if (o.o && !o.term) pvMetti(t, o.o, o.tit);
  pal.className = "mtFP"; n.className = "mtFN"; if (o.term) { const b = document.createElement("b"); b.textContent = o.term; n.append(b); } n.append(o.nome || "");
  f.append(t, pal); if (o.term) f.append(n); return f;
}
function metro(ol, PP){
  const A = S.seq, K = [...ol.children], ora = new Date(), c = inCorso(), fatte = A.filter(a=>a.stato==="fatta").length;
  const pv = a => PP && a.stato==="prog" ? PP.v.get(a.u) : null, tr = a => gruppo(a.tipo)==="treno";
  const ini = a => { const v = pv(a), p = D(a.p_ini); return a.inizio ? {d:D(a.inizio), tipo:"ef", p} : v ? {d:v.ini, tipo:"st", p, o:v.oi, tit:tr(a) ? "Partenza prevista" : "Inizio previsto"} : {d:p, tipo:"", p}; };
  const fin = a => { const v = pv(a), p = fineProg(a); if (a.fine) return {d:D(a.fine), tipo:"ef", p}; if (a.stato==="corso") { const w = PP && !tr(a) && PP.v.get(a.u); if (w) return {d:w.fin, tipo:"st", p, o:w.o, tit:"Fine prevista"}; const s = stima(a, ora, true); if (s && s.eta) return {d:s.eta, tipo:"st", p, o:s.gps && s.gps.o, tit:"Arrivo previsto"}; } return v ? {d:v.fin, tipo:"st", p, o:v.o, tit:tr(a) ? "Arrivo previsto" : "Fine prevista"} : {d:p, tipo:"", p}; };
  const tratto = (li, cl, q) => { const t = mtDiv("mtL" + cl, li); if (q > 0) mtDiv("mtLP", t).style.height = 100*q + "%"; return t; };
  const disco = (t, q) => { const m = mtDiv("mtLQ", t), o = mtDiv("mtLO", t), P = t.querySelector(".mtLP"); m.setAttribute("role", "img"); m.setAttribute("aria-label", "Adesso, ore " + hm(ora)); o.textContent = hm(ora); o.setAttribute("aria-hidden", "true");
    const metti = v => { m.style.top = 100*v + "%"; o.style.top = `clamp(32px,${100*v}%,calc(100% - 32px))`; if (P) P.style.height = 100*v + "%"; }, k = S.id + "|" + t.parentNode.dataset.u;
    if (metroP && metroP.k === k && metroP.q !== q) { metti(metroP.q); m.getBoundingClientRect(); metti(q); } else metti(q); metroP = {k, q}; };
  // capolinea di partenza
  const cIn = document.createElement("li"), cFi = document.createElement("li"); cIn.className = "capo inizio"; cFi.className = "capo fine";
  cIn.append(fermataDi({...ini(A[0]), nome:A[0].da, ok:A[0].stato!=="prog", term:"Inizio servizio"}));
  tratto(cIn, "", A[0].stato!=="prog" ? 1 : 0);
  A.forEach((a, i)=>{ const li = K[i], b = A[i+1], F = fin(a), f = a.stato==="fatta", via = a.stato!=="prog";
    const q = f ? 1 : a.stato==="corso" && a.inizio && F.d ? Math.min(1, Math.max(0, (ora - D(a.inizio))/Math.max(1, F.d - D(a.inizio)))) : 0;
    if (i) tratto(li, " su", via ? 1 : 0);
    const t = tratto(li, "", q); if (a.stato==="corso" || (c < 0 && !concluso() && f && i === fatte - 1)) disco(t, q);
    const fi = fermataDi({...F, ok:f}); fi.classList.add("fin"); li.append(fermataDi({...ini(a), ok:via}), fi);
    tratto(li, " tra", (b ? b.stato!=="prog" : f) ? 1 : 0);
    if (!b) cFi.append(fermataDi({...F, nome:a.a || a.da, ok:f, term:"Fine servizio"})); });
  ol.prepend(cIn); ol.append(cFi);
}
// (25/12, Cesare) maschera: a turno iniziato si vedono 4 posti (passata, corrente, 2 successive; Inizio e Fine servizio contano come posti). Prima dell'inizio e a turno finito si vede tutto
let tuttoT = false, maschK = null, maschDa = null, maschT0 = 0, maschR = 0;
const MASCH_MS = 450;
const soloRiep = () => !!S && !modifica && !S.cassa && S.seq.length > 0 && !concluso() && S.seq.every(a=>a.stato==="prog"); // turno mai iniziato
function maschera(ol){
  cancelAnimationFrame(maschR); ol.style.height = ""; ol.classList.remove("masch");
  const iniziato = S.seq.some(a=>a.stato!=="prog") && !concluso(), b = $("bTut"), c = inCorso() >= 0 ? inCorso() : S.seq.findIndex(a=>a.stato==="prog");
  b.hidden = modifica || !iniziato || c < 0; b.textContent = tuttoT ? "Solo 4 attività" : "Tutto il turno";
  const segue = tuttoT && !b.hidden; document.querySelector("#vT .modbar").classList.toggle("segue", segue); if (!segue) { ol.style.paddingBottom = ""; cancelAnimationFrame(segR); }
  if (b.hidden) { maschK = null; return; }
  const K = [...ol.children], k = S.id + "|" + c, ora = performance.now();
  if (segue) { if (maschK !== k) { const stesso = maschK && maschK.startsWith(S.id + "|"); maschK = k; segui(stesso); } else segSpazio(ol, K[c]); return; }
  if (maschK && maschK !== k && maschK.startsWith(S.id + "|") && ol.offsetParent && !matchMedia("(prefers-reduced-motion:reduce)").matches) { maschDa = +maschK.split("|")[1]; maschT0 = ora; }
  else if (maschK !== k) maschDa = null;
  maschK = k; ol.classList.add("masch");
  const mostra = (a, z) => K.forEach((l, i)=>{ l.hidden = i < a || i > z; }); // K[0] è Inizio servizio: la corrente è K[c+1]
  const ferma = () => { maschDa = null; mostra(c, c + 3); ol.style.height = ""; ol.scrollTop = 0; };
  if (maschDa == null || ora - maschT0 >= MASCH_MS) { ferma(); return; }
  const p = Math.min(maschDa, c), u = Math.max(maschDa, c) + 3; mostra(p, u);
  const su = i => K[i].getBoundingClientRect().top - K[p].getBoundingClientRect().top, giu = i => K[Math.min(i, K.length - 1)].getBoundingClientRect().bottom - K[p].getBoundingClientRect().top;
  const s0 = su(maschDa), s1 = su(c), h0 = giu(maschDa + 3) - s0, h1 = giu(c + 3) - s1;
  const passo = t => { const q = Math.min(1, Math.max(0, (t - maschT0)/MASCH_MS)), e = 1 - (1 - q)**3;
    if (q >= 1) { ferma(); return; } ol.style.height = h0 + (h1 - h0)*e + "px"; ol.scrollTop = s0 + (s1 - s0)*e; maschR = requestAnimationFrame(passo); };
  passo(ora);
}
// turno intero: stesso movimento della maschera, ma scorre la pagina. L'attività passata si ferma sempre sotto i tasti, le altre restano visibili sopra e sotto
let segR = 0, segY = 0;
const segMeta = l => { const m = document.querySelector("#vT .modbar"); return l.getBoundingClientRect().top + scrollY - m.offsetHeight - (parseFloat(getComputedStyle(m).top) || 0) - 4; };
function segSpazio(ol, l){ // spazio in fondo, perché anche le ultime attività arrivino alla stessa altezza
  if (!ol.offsetParent) return; const y = segMeta(l), gia = parseFloat(ol.style.paddingBottom) || 0, m = Math.max(0, Math.ceil(y + innerHeight - (document.documentElement.scrollHeight - gia))); if (m !== gia) ol.style.paddingBottom = m ? m + "px" : ""; return y; }
function segui(anima){
  cancelAnimationFrame(segR); const ol = $("seq"), l = ol.children[+maschK.split("|")[1]]; if (!l || !ol.offsetParent) return;
  const y1 = segSpazio(ol, l), y0 = scrollY, t0 = performance.now();
  if (!anima || matchMedia("(prefers-reduced-motion:reduce)").matches) { window.scrollTo(0, y1); return; }
  const passo = t => { const q = Math.min(1, Math.max(0, (t - t0)/MASCH_MS)); window.scrollTo(0, y0 + (y1 - y0)*(1 - (1 - q)**3)); if (q < 1) segR = requestAnimationFrame(passo); };
  segR = requestAnimationFrame(passo);
}
for (const e of ["touchstart", "wheel"]) window.addEventListener(e, ()=>cancelAnimationFrame(segR), {passive:true}); // il dito ha la precedenza
window.addEventListener("hashchange", ()=>setTimeout(()=>{ if (tuttoT && maschK && location.hash === "#turno") segui(false); }, 0));
function renderTurno(){
  const ol = $("seq"); ol.textContent = ""; ol.classList.remove("scarti");
  if (!S.seq.length && S.assenza) { const li=document.createElement("li"); li.className="empty"; li.style.setProperty("--c","var(--line)"); li.textContent = nomeAss(S.assenza) + ": " + oreMin(Math.round(oreAss(S.assenza, S.data)*60)) + " h. Per toglierle tieni premuto il giorno nella scheda Mese."; ol.append(li); }
  const PP = modifica ? null : pvPiano(new Date());
  S.seq.forEach((a,i)=>{
    const li = document.createElement("li"); li.style.setProperty("--c", `var(${GR[gruppo(a.tipo)][1]})`); if (a.stato==="fatta") li.className="done"; else if (a.stato==="corso") li.className="corso"; else if (i === S.seq.findIndex((x,k)=>k > inCorso() && x.stato==="prog")) li.className="pross";
    const it = document.createElement("div"); it.className="it"; it.tabIndex=0; it.setAttribute("aria-label", "Attività "+(i+1)+": tieni premuto per spostarla, Alt + frecce da tastiera");
    const tm = document.createElement("time");
    const ini = a.inizio ? D(a.inizio) : D(a.p_ini), fin = a.fine ? D(a.fine) : (ini && a.dur ? new Date(ini.getTime()+a.dur*60000) : null);
    // colonna orari (scelta di Cesare): in alto inizio effettivo, in mezzo inizio e fine programmati, in basso fine effettiva (stima se in corso)
    tm.className = "col"; const eS = a.stato==="corso" ? stima(a, new Date(), true).eta : null, fE = a.fine ? D(a.fine) : eS;
    const riga = (cl, d, tit, pr) => { const r = document.createElement("span"); r.className = cl + (d ? "" : " vuoto"); r.textContent = d ? hm(d) : "--:--"; r.title = tit;
      const n = scarto(d, pr), i = document.createElement("i"); i.className = "sc" + (n == null ? "" : n > 0 ? " rit" : " ant"); // (23/12, Cesare) scarto in minuti: rosso ritardo, verde in orario o anticipo
      if (n != null) { i.textContent = (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n) + "'"; i.title = n ? Math.abs(n) + (n === 1 || n === -1 ? " minuto" : " minuti") + (n > 0 ? " di ritardo" : " di anticipo") : "In orario"; ol.classList.add("scarti"); }
      r.append(i); tm.append(r); };
    const pv = PP && a.stato==="prog" && gruppo(a.tipo)==="treno" ? PP.v.get(a.u) : null; riga("ef" + (pv ? " st" : ""), a.inizio ? D(a.inizio) : pv ? pv.ini : null, pv ? "Partenza prevista" : "Inizio effettivo", D(a.p_ini)); riga("pr", D(a.p_ini), "Inizio programmato"); riga("pr", fineProg(a), "Fine programmata"); riga("ef" + (a.stato==="corso" || pv ? " st" : ""), pv ? pv.fin : fE, pv ? "Arrivo previsto" : a.stato==="corso" ? "Fine stimata" : "Fine effettiva", fineProg(a));
    const nm = document.createElement("div"); nm.className="nm"; const sp = document.createElement("span"); sp.className="ico"; sp.innerHTML = iconaDi(a); const tt = document.createElement("span"); tt.className="tt"; tt.textContent = (i+1)+". "+a.tipo+(a.treno?" "+a.treno:""); const sm = document.createElement("small"); sm.textContent = [a.da && a.a && a.da!==a.a ? a.da+" → "+a.a : a.da, a.dur ? a.dur+"'" : "", a.note].filter(Boolean).join(" · ").replace(/ · (?=\d+')/, " ·\u00a0"); tt.append(sm); { const q = PP && gruppo(a.tipo)==="treno" && PP.v.get(a.u), sg = a.stato==="corso" ? pvArrivo(stima(a, new Date(), true)) : q && a.stato==="prog" ? pvTra(+q.finLo, +q.finHi) : null; if (sg) { const w = document.createElement("small"); w.className = "pvA"; const sp = document.createElement("span"); sp.textContent = sg; w.append("Arrivo ", sp); const og = a.stato==="corso" ? (stima(a, new Date(), true).gps || {}).o : q.o; if (og) pvMetti(sp, og, "Arrivo previsto"); tt.append(w); } } if (a.ctl && !a.ctl.ok && a.stato !== "fatta") { const ct = document.createElement("small"); ct.className = "baC"; ct.textContent = "Da controllare: " + a.ctl.nome + " non è più nella base"; tt.append(ct); } nm.append(sp, tt);
    const bd = document.createElement("span"); bd.className = "badge" + (a.stato==="corso"?" cor":a.stato==="fatta"?" fat":""); bd.textContent = a.stato==="corso"?"in corso":a.stato==="fatta"?"fatta":"programmata"; bd.title = bd.textContent;
    it.append(tm, nm, bd);
    li.dataset.u = a.u;
    const apri = () => { if (trascinato) { trascinato = false; return; } sel = i; location.hash = "attivita"; };
    it.addEventListener("keydown", e=>{
      if (e.altKey && (e.key==="ArrowUp"||e.key==="ArrowDown")) { e.preventDefault(); if (!modifica || a.stato==="corso") return; const j = i + (e.key==="ArrowUp"?-1:1); if (j<0||j>=S.seq.length||S.seq[j].stato==="corso") return; sposta(i, j); salvaB(); renderTutto(); const t = $("seq").querySelectorAll("li[data-u]")[j]; if (t) t.querySelector(".it").focus(); } });
    it.addEventListener("contextmenu", e=>e.preventDefault());
    const fisso = a.stato==="corso"; // l'attività in corso resta al suo posto
    if (!fisso && modifica) it.addEventListener("pointerdown", e=>inizioPressione(e, li));
    const ops = document.createElement("div"); ops.className="ops";
    const man = document.createElement("span"); man.className="man"; man.append(icona("grip"), "Sposta"); man.title="Trascina per spostare"; man.setAttribute("aria-hidden","true");
    if (fisso) man.className = "man off"; else man.addEventListener("pointerdown", e=>{ e.stopPropagation(); inizioPressione(e, li, true); });
    let selDur = null;
    if (a.stato!=="fatta") {
      selDur = document.createElement("select"); selDur.className = "dur"; selDur.setAttribute("aria-label", "Durata di "+a.tipo);
      const v = Math.round(+a.dur||0), opz = [...new Set([...Array.from({length:12},(_,k)=>(k+1)*5), ...(v>0?[v]:[])])].sort((x,y)=>x-y);
      selDur.innerHTML = opz.map(m=>`<option value="${m}"${m===v?" selected":""}>${m}'</option>`).join("");
      selDur.addEventListener("pointerdown", e=>e.stopPropagation());
      selDur.addEventListener("change", ()=>{ const fo = (voci().find(x=>x.a===a)||{}).fin; a.dur = +selDur.value; if (a.p_fine && a.p_ini) a.p_fine = new Date(D(a.p_ini).getTime() + a.dur*M).toISOString(); if (a.stato==="prog") dominoDopo(a, fo); salvaB(); renderTutto(); });
    }
    const bApri = document.createElement("button"); bApri.className="sm"; bApri.textContent="Apri"; bApri.addEventListener("click", apri);
    const bDel = document.createElement("button"); bDel.className="x"; bDel.append(icona("x")); bDel.setAttribute("aria-label","Elimina "+a.tipo); bDel.title="Elimina";
    bDel.disabled = a.stato==="corso";
    bDel.addEventListener("click", ()=>{ if (bDel.dataset.ok!=="1") { bDel.dataset.ok="1"; bDel.classList.add("ok"); bDel.textContent="Elimina?"; setTimeout(()=>{ if (bDel.isConnected) { bDel.dataset.ok=""; bDel.classList.remove("ok"); bDel.textContent=""; bDel.append(icona("x")); } }, 4000); return; } S.seq.splice(i,1); salvaB(); renderTutto(); });
    if (modifica) { ops.append(man); if (selDur) ops.append(selDur); ops.append(bApri, bDel); li.append(it, ops); ol.append(varco(i), li); }
    else { const dx = document.createElement("div"); dx.className = "dx"; bd.remove(); dx.append(bApri); it.append(dx); tm.remove(); /* gli orari stanno alle fermate */ li.append(it); ol.append(li); } // vista compatta: solo Apri
  });
  if (S.seq.length && modifica) ol.append(varco(S.seq.length));
  else if (S.seq.length) metro(ol, PP);
  const soloR = soloRiep(); /* (25/12, Cesare) prima dell'inizio solo il riepilogo: attività e linea compaiono quando il turno parte (o con Modifica turno) */
  if (!modifica) ol.hidden = soloR;
  pvRiquadro();
  maschera(ol);
  const conO = modifica && (conOrari ?? haOrari()), cv = conO; /* il calendario c'è sempre, anche ancora vuoto: le attività si trascinano sul giorno */
  $("orS").hidden = !modifica; $("orSi").classList.toggle("on", conO); $("orNo").classList.toggle("on", !conO); $("orSi").setAttribute("aria-pressed", conO); $("orNo").setAttribute("aria-pressed", !conO);
  ol.classList.toggle("senza", modifica && !conO); $("addT").textContent = S.seq.length ? "Aggiungi in coda" : "Aggiungi un'attività";
  ol.hidden = cv || soloR; $("cal").hidden = !cv; $("calH").hidden = !cv;
  if (cv) renderCal(); else { $("slitta").hidden = true; }
  $("bAnn").hidden = !modifica; $("bOrig").hidden = !modifica || !(S.orig || []).length; mostraBozza();
  $("bMkT").innerHTML = soloR ? '<i class="icCar"></i>' : "Metti su FerroMercato"; $("bMkT").title = "Metti su FerroMercato"; $("bMkT").setAttribute("aria-label", "Metti su FerroMercato");
  if (modifica) $("rMod").append($("bMod")); else if (soloR) { if ($("bMkT").parentNode.id !== "isRie" || $("bMod").parentNode.id !== "isRie") $("isRie").append($("bMkT"), $("bMod"), $("bDet")); } /* prima dell'inizio stanno a sinistra di Inizia */
  else if ($("bMod").parentNode.id) $("bTut").after($("bMod"), $("bMkT")); // Salva sta in basso accanto ad Annulla, Modifica turno in alto
  ol.classList.toggle("mod", modifica); ol.classList.toggle("chiuso", concluso()); $("bMod").textContent = modifica ? "Salva" : "Modifica turno"; $("bMod").className = modifica ? "go" : "sm"; $("bMod").hidden = !S.seq.length && !modifica; /* (10/12) turno svuotato in modifica: Salva resta */
  $("addEnd").hidden = S.seq.length>0 && !cv;
  renderGio();
  if (soloR) S.seq.forEach((a, i)=>{ if (!a.ctl || a.ctl.ok) return; const d = document.createElement("div"); d.textContent = "Da controllare: " + a.ctl.nome + " non è più nella base (" + (i + 1) + ". " + a.tipo + (a.treno ? " " + a.treno : "") + ")"; $("gGio").append(d); }); /* l'avviso dell'elenco, che qui non si vede */
  { const T = $("avR"), b = $("avRb"); b.textContent = ""; // (25/12, Cesare) prima dell'inizio tutti gli avvisi stanno in una tendina sotto il riepilogo, col numero in vista anche da chiusa
    if (soloR) { b.append(...[...$("gLim").children, ...$("gGio").children].map(x=>x.cloneNode(true))); if ($("gMP").textContent) { const d = document.createElement("div"); d.append(...[...$("gMP").childNodes].map(x=>x.cloneNode(true))); b.append(d); } }
    const n = b.children.length; T.hidden = !n; $("avRt").textContent = n + (n === 1 ? " avviso" : " avvisi"); if (T.dataset.k !== S.id) { T.dataset.k = S.id; T.open = false; } }
}

// (17/12, Cesare) avviso subito, anche mentre rimoduli: regole tra più giorni che toccano questo turno (riposo prima e dopo, RFR, notti)
function renderGio(){ const el = $("gGio"); el.textContent = ""; if (!S || !S.data || S.assenza || !S.seq.length) return;
  let V = []; try { V = S.cassa ? irrCassa(S.data).tutte : controlliDi(S.data).filter(v=>v.k === S.data || v.a === S.data); } catch(e) { return; }
  V.forEach(v=>{ const d = document.createElement("div"), sm = document.createElement("small");
    d.textContent = fraseIrr(v, S.data);
    sm.textContent = " · " + v.cit; d.append(sm); el.append(d); }); }
const fraseIrr = (v, k) => v.k === k ? v.t : /^Riposo prima del turno/.test(v.t) && v.a === k ? v.t.replace("Riposo prima del turno", "Riposo dopo questo turno, fino a quello di " + giornoIt(v.k)).replace(/ \(fine del turno prima alle [^)]*\)/, "") : "Turno di " + giornoIt(v.k) + ": " + v.t;
function renderAtt(){
  if (!S.seq.length) { $("vA").querySelector(".board").hidden = true; return; }
  $("vA").querySelector(".board").hidden = false;
  sel = Math.max(0, Math.min(sel, S.seq.length-1));
  const a = S.seq[sel], g = gruppo(a.tipo), now = new Date(), s = stima(a, now, true);
  $("bK").textContent = GR[g][0] + (a.stato==="corso" ? " · in corso dalle "+hm(D(a.inizio)) : a.stato==="fatta" ? " · fatta" : " · programmata" + (a.p_ini ? " alle "+hm(D(a.p_ini)) : ""));
  $("bW").textContent = a.tipo + (a.treno ? " " + a.treno : ""); $("hIco").innerHTML = iconaDi(a); // icona grande in alto al posto del titolo
  $("bE").hidden = !(a.da || a.a); $("eA").textContent = a.da||""; $("eB").textContent = a.a||"";
  $("pos1").textContent = (sel+1) + " di " + S.seq.length;
  $("bPrev").disabled = sel===0; $("bNext").disabled = sel===S.seq.length-1;
  $("bWaA").hidden = !(waTreno(a) && a.inizio);
  try { mpGpsTasto(a); } catch(e) {} // (19/12) tasto della stima con la posizione
  const st = $("st"); st.className = "st"; $("track").classList.remove("regola"); $("knob").hidden = true;
  if (!s) { $("fill").style.width="0"; $("nP").textContent="0%"; $("nR").textContent = a.dur ? mins(a.dur) : "--"; $("nRl").textContent="previsti"; $("nE").textContent = a.p_fine ? hm(D(a.p_fine)) : "--:--"; st.textContent = "Tocca Inizia quando cominci."; }
  else {
    $("fill").style.width = s.pct+"%"; $("knob").style.left = s.pct+"%"; $("nP").textContent = a.dur||a.fine ? s.pct+"%" : "--";
    if (a.fine) { $("nR").textContent = mins(s.el); $("nRl").textContent="durata"; } else if (a.dur) { $("nR").textContent = mins(s.rem); $("nRl").textContent="mancano"; } else { $("nR").textContent = mins(s.el); $("nRl").textContent="trascorsi"; }
    $("nE").textContent = hm(s.eta);
    if (a.fermoDa) { st.textContent = "Fermo dalle " + hm(D(a.fermoDa)) + "."; st.classList.add("late"); }
    else if (g==="pausa" && !a.fine) { const e = s.el; st.textContent = e < 15 ? `Pausa: ${mins(15-e)} ai 15' netti, ${mins(30-e)} ai 30'.` : e < 30 ? `15' raggiunti; ai 30' mancano ${mins(30-e)}.` : "Pausa di 30' raggiunta."; st.classList.add(e>=30?"ok":"late"); }
    else if (fineProg(a) && s.eta && Math.abs(s.eta - fineProg(a)) < 12*3600000) { // scostamento: -N anticipo, 0 in orario, +N in rosso ritardo (formato scelto da Cesare)
      const late = Math.round((s.eta - fineProg(a))/60000), b = document.createElement("b");
      b.className = "dev" + (late>0 ? " rit" : late<0 ? " ant" : ""); b.textContent = late>0 ? `+${late}'` : late<0 ? `-${-late}'` : "0";
      st.textContent = (a.fine ? "Fine " : "Fine stimata ") + hm(s.eta) + ` · prog. ${hm(fineProg(a))} · `; st.append(b); if (s.vel && !a.fine) st.append(` · media reale ${Math.round(s.vel.v)} km/h su ${s.vel.n} ${s.vel.n === 1 ? "viaggio" : "viaggi"}`); if (s.gps && !a.fine) st.append(s.gps.fuori ? " · posizione lontana dal percorso" : ` · GPS: mancano ${String(Math.round(s.gps.resto*10)/10).replace(".", ",")} km`);
      if (false) { // tasto "In orario" (richiesta Cesare): porta la barra al punto che dà fine = fine programmata
        const bo = document.createElement("button"); bo.className = "sm inorario"; bo.type = "button"; bo.textContent = "In orario"; bo.title = "Regola la barra per finire alle " + hm(fineProg(a));
        bo.addEventListener("click", ()=>{ const now = new Date(), rem = Math.max(0, (fineProg(a) - now)/60000), pct = Math.min(100, Math.max(0, Math.round(100*(1 - rem/a.dur))));
          a.eventi = a.eventi || []; a.eventi.push({tipo:"pos", metodo:"in orario", ora: now.toISOString(), pct, rem: +rem.toFixed(1), fermo: a.fermo||0}); salva(); renderTutto(); });
        /* tasto "In orario" tolto il 10/12 */ } }
    else st.textContent = a.fine ? "Attività conclusa." : (a.dur ? `Durata prevista ${a.dur}'.` : "Tocca Termina quando hai finito.");
    if (a.fermo) st.append(` · soste ${Math.round(a.fermo)}'`);
  }
  $("bGo").hidden = a.stato!=="prog"; $("bEnd").hidden = a.stato!=="corso";
  $("bZero").hidden = !((a.stato==="corso" && a.fermoDa) || a.stato==="fatta"); $("bZero").dataset.ok=""; $("bZero").textContent = "Azzera";
  $("bStop").hidden = !(a.stato==="corso" && (g==="auto"||g==="treno"||g==="vettura"||g==="scorta")); $("bStop").textContent = a.fermoDa ? "Ripartito" : "Fermo";
  if (S.cassa) { ["bGo", "bEnd", "bZero", "bStop", "bWaA"].forEach(x=>{ $(x).hidden = true; }); if (!s) st.textContent = "Turno in cassaforte: non si avvia."; } // (23/12)
  // campi
  if (!$("vA").contains(document.activeElement) || document.activeElement.tagName==="BUTTON") {
    $("fT").value = a.tipo; $("fN").value = a.treno||""; $("fL").value = a.loco||""; $("fDa").value = a.da || (sel > 0 && a.stato === "prog" ? luogoDopo(S.seq[sel-1]) : "") || ""; $("fA").value = a.a||""; try { mpLocSpia(); } catch(e) {} try { mpIsRiempi(a); } catch(e) {}
    $("fPi").value = a.p_ini ? hm(D(a.p_ini)) : ""; $("fD").value = a.dur||""; $("fI").value = a.inizio ? hm(D(a.inizio)) : ""; $("fF").value = a.fine ? hm(D(a.fine)) : ""; $("fNo").value = a.note||"";
    campiTreno(g==="treno"||g==="vettura"||g==="scorta"); const pi = D(a.p_ini); $("fAr").value = pi && a.dur ? hm(new Date(pi.getTime()+a.dur*60000)) : (a.p_fine ? hm(D(a.p_fine)) : "");
  }
  $("rTr").hidden = !(g==="treno"||g==="loco"||g==="vettura"||g==="scorta"); $("fN").parentElement.hidden = !(g==="treno"||g==="vettura"||g==="scorta"); $("fL").parentElement.hidden = g==="vettura";
  // deadline del treno visualizzato
  const dl = deadline().find(d=>d.k===sel), dA = $("dlA"); $("rPresa").hidden = g!=="treno" && g!=="scorta";
  if (document.activeElement !== $("fPr")) $("fPr").value = a.presa || "";
  dA.hidden = !dl; if (dl) { dA.textContent = "Deadline: " + etDl(dl) + (dl.eff ? (dl.eff > dl.entro ? " · superata di " + mins((dl.eff-dl.entro)/M) : " · rispettata (" + hm(dl.eff) + ")") : (dl.prog ? " · margine " + mins((dl.entro-dl.prog)/M) : "")) + (dl.dubbio ? " · in arrivo o con origine? Sceglilo qui sotto" : "");
    dA.classList.toggle("late", (dl.eff || new Date()) > dl.entro); }
}

// pannello a un tocco: "Avanti" chiude l'attività in corso adesso e fa partire la successiva nello stesso minuto
let annulla = null, tUndo = null;
const nomeDi = a => a.tipo + (a.treno ? " " + a.treno : "");
function passi(){ const c = inCorso(); const n = S.seq.findIndex((x,i)=>i>c && x.stato==="prog"); return {c, n}; }
function renderGuida(){
  const g = $("guida"); if (location.hash === "#attivita" || location.hash === "#indennita" || !S.seq.length || S.cassa) { g.hidden = true; $("dock").hidden = true; document.body.classList.remove("conDock"); return; }
  g.hidden = false; $("dock").hidden = false; document.body.classList.add("conDock"); const {c, n} = passi(), now = new Date(), info = $("gInfo"), b = $("bAv"); info.textContent = "";
  const a = c>=0 ? S.seq[c] : null, nx = n>=0 ? S.seq[n] : null, s = a ? stima(a, now, true) : null;
  const ico = document.createElement("span"); ico.className = "ico"; ico.innerHTML = iconaDi(a || nx || {tipo:""});
  const tx = document.createElement("div"); tx.className = "gT"; const nb = document.createElement("b"), sm = document.createElement("small");
  if (a) {
    nb.textContent = nomeDi(a); sm.append("dalle " + hm(D(a.inizio)) + (pvArrivo(s) ? " · arrivo " + pvArrivo(s) : s && s.eta ? " · fine " + hm(s.eta) : ""));
    const fp = fineProg(a); if (s && s.eta && fp && Math.abs(s.eta - fp) < 12*3600000) { const late = Math.round((s.eta - fp)/60000), d = document.createElement("span"); d.className = late>0 ? "rit" : late<0 ? "ant" : ""; d.textContent = " " + (late>0 ? "+"+late+"'" : late<0 ? "-"+(-late)+"'" : "0"); sm.append(d); }
    if (a.fermoDa) sm.append(" · fermo dalle " + hm(D(a.fermoDa)));
  } else if (nx) { nb.textContent = "Prossima: " + nomeDi(nx); sm.textContent = nx.p_ini ? "programmata alle " + hm(D(nx.p_ini)) : "da iniziare"; }
  else { nb.textContent = "Tutte le attività sono fatte"; sm.textContent = "Servizio chiuso."; }
  tx.append(nb, sm); info.append(ico, tx);
  const dl = deadline().find(d=>!d.fatto || S.seq[d.k].stato==="corso"), gD = $("gDl"); gD.textContent = "";
  if (dl) { const ora = dl.eff || now, marg = Math.round((dl.entro - (dl.eff || dl.prog || now))/M), sup = (dl.eff ? dl.eff : now) > dl.entro;
    gD.className = "gDl" + (sup ? " sup" : ""); gD.append("Deadline " + (dl.treno ? dl.treno + ": " : "") + etDl(dl));
    if (!dl.eff && marg != null && !isNaN(marg)) gD.append(" · margine " + (marg<0 ? "−" : "") + mins(Math.abs(marg)));
    if (dl.dubbio) gD.append(" · in arrivo o con origine? Sceglilo nel treno"); }
  const gL = $("gLim"); gL.textContent = "";
  const riga = (t, rif) => { const r = document.createElement("div"), sm3 = document.createElement("small"); sm3.textContent = " · " + rif; r.append(t, sm3); gL.append(r); };
  oltreLimiti().forEach(([t, rif])=>riga(t, rif));
  // (15/12, Cesare) avviso rosso anche quando il programmato RIMODULATO (orari spostati nel turno) finisce dopo la fine max, non solo l'originale
  const LMg = limiti(); if (LMg && !S.chiuso) { const z = pvPronto ? pvSfora(now) : null, of = oltreFine(), cit = citaFine();
    if (of) riga(of[0], of[1]);
    else if (z && z.liv === 2) riga("Fine servizio prevista " + hm(z.fin) + ", massima " + hm(z.max) + (z.oltre >= 1 ? ": " + mins(z.oltre) + " oltre" : ": al limite") + ". Avvisa la sala", cit);
    pvAvvisa(of ? null : z); $("gRis").textContent = !of && z && z.liv === 1 ? "Fine servizio massima " + hm(z.max) + " a rischio: prevista " + pvTra(+z.lo, +z.hi) : ""; } else $("gRis").textContent = "";
  const mp = mancaPausa(), gM = $("gMP"); gM.textContent = "";
  if (mp && mp.lunga) { const v = mp.lunga; gM.append("Orari da controllare"); const sm2 = document.createElement("small"); sm2.textContent = " · " + nomeDi(v.a) + (v.a.stato === "corso" ? " è in corso dal " : " va dal ") + dataBreve(v.ini) + " " + hm(v.ini) + (v.a.stato === "corso" ? ": se è finita, chiudila o correggi l'orario" : " al " + dataBreve(v.fin) + " " + hm(v.fin)); gM.append(sm2); }
  else if (mp) { gM.append("Manca Pausa"); const sm2 = document.createElement("small"); sm2.textContent = " · " + mins((mp.a-mp.da)/M) + " di lavoro senza pausa, " + hm(mp.da) + "–" + hm(mp.a); gM.append(sm2); }
  const co = continuo(now), gC = $("gCo"); gC.textContent = ""; gC.className = "gCo";
  if (co && !S.chiuso) {
    if (co.pausa) { gC.classList.add("pau"); gC.textContent = "Lavoro continuativo: in pausa dalle " + hm(co.pausa) + ", alla ripresa riparte da 6h"; }
    else { const r = Math.round((co.limite - now)/M); gC.classList.add(r<0 ? "sup" : r<=30 ? "poco" : "x");
      gC.textContent = r>=0 ? "Lavoro continuativo: restano " + mins(r) + " (pausa entro le " + hm(co.limite) + ")" : "Lavoro continuativo: 6h superate di " + mins(-r) + " (dalle " + hm(co.limite) + ")"; }
    const z = pvPronto ? pvSei(now) : null; if (z) { const d = document.createElement("small"); d.className = "gSei"; d.textContent = pvSeiTesto(z); gC.append(d); if (!z.ok) gC.classList.replace("x", "poco") || gC.classList.replace("pau", "poco"); }
  }
  $("gFill").style.width = (s ? s.pct : 0) + "%";
  b.hidden = !a && !nx; b.textContent = ""; const l2 = document.createElement("small");
  if (a && nx) { b.append("Avanti", icona("dx")); l2.textContent = "fine " + a.tipo + ", inizia " + nomeDi(nx); }
  else if (a) { b.append("Termina", icona("dx")); l2.textContent = nomeDi(a) + " è l'ultima attività"; }
  else if (nx) { b.append("Inizia", icona("dx")); l2.textContent = nomeDi(nx); }
  const ind = puoIndietro(), bi = $("bInd"), bp = $("bPa"), dr = b.closest(".dRow"); dr.classList.toggle("tre", !!ind); bi.hidden = !ind; bp.hidden = !ind || b.hidden;
  if (ind) { const ap = ind.c >= 0 ? S.seq[ind.c] : null; bi.setAttribute("aria-label", "Indietro: " + (ap ? (aggiunta(ap) ? "togli " : "azzera ") + nomeDi(ap) : "") + (ind.p >= 0 ? (ap ? " e riapri " : "riapri ") + nomeDi(S.seq[ind.p]) : ", turno da iniziare"));
    bp.disabled = !!(a && (a.tipo === "Attesa" || a.tipo === "Pausa")); bp.setAttribute("aria-pressed", String(bp.disabled)); bp.setAttribute("aria-label", bp.disabled ? a.tipo + " in corso: finisce con Avanti" : "Pausa: inserisci un'attesa adesso"); }
  waTasto();
  b.append(l2); b.classList.toggle("pronto", !!(a && s && s.eta && now >= s.eta && !a.fermoDa));
}
// "Indietro" (Cesare 24/12): azzera l'attività in corso e riapre la precedente, un passo per tocco fino all'inizio del turno. Annulla rifà i passi uno alla volta.


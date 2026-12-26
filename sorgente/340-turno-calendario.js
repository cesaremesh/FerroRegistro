function renderCal(){
  const cal = $("cal"); cal.textContent = ""; const V = voci().filter(v=>v.ini);
  const vuotoC = !V.length, iV = vuotoC ? inizioT().getTime() : 0; // calendario ancora vuoto: da 2 ore prima dell'inizio a 10 dopo
  const lm = limiti(), fineUlt = vuotoC ? iV + 7*3600000 : Math.max(...V.map(v=>v.fin.getTime()));
  const t0 = new Date((vuotoC ? iV : Math.min(...V.map(v=>v.ini.getTime()))) - 2*3600000); /* 2 ore libere anche sopra, per trascinare all'indietro */ t0.setMinutes(0,0,0);
  const t1 = new Date(Math.max(fineUlt + 3*3600000, lm ? lm.fine_max.getTime() + 30*M : 0)); t1.setMinutes(60,0,0); // oltre la fine: margine per lo straordinario
  // (12/12, bug segnalato da Cesare) le attività brevi (5', 20') a 1,4 px/min sarebbero alte pochi pixel: con l'altezza minima sbordavano sulla successiva.
  // Ora la scala è "elastica": ogni attività ha almeno MINH px e il tempo intorno si allarga solo lì; ore, linee e trascinamento usano la stessa scala.
  const MINH = 46, tt = [...new Set([t0.getTime(), t1.getTime(), ...V.flatMap(v=>[v.ini.getTime(), v.fin.getTime()])])].filter(t=>t>=t0.getTime() && t<=t1.getTime()).sort((p,q)=>p-q);
  const hh = tt.slice(1).map((t,k)=>(t - tt[k])/M*PPM);
  V.forEach(v=>{ const a = tt.indexOf(v.ini.getTime()), z = tt.indexOf(v.fin.getTime()); if (a<0 || z<=a) return; let sh = 0; for (let k=a; k<z; k++) sh += hh[k];
    if (sh > 0 && sh < MINH) for (let k=a; k<z; k++) hh[k] *= MINH/sh; });
  const yy = [0]; hh.forEach((h,k)=>yy.push(yy[k] + h));
  const y = d => { const t = +d; if (t <= tt[0]) return (t - tt[0])/M*PPM; for (let k=1; k<tt.length; k++) if (t <= tt[k]) return yy[k-1] + (t - tt[k-1])/(tt[k] - tt[k-1])*hh[k-1]; return yy.at(-1) + (t - tt.at(-1))/M*PPM; };
  const yInv = px => { if (px <= 0) return new Date(tt[0] + px/PPM*M); for (let k=1; k<yy.length; k++) if (px <= yy[k]) return new Date(tt[k-1] + (hh[k-1] ? (px - yy[k-1])/hh[k-1] : 0)*(tt[k] - tt[k-1])); return new Date(tt.at(-1) + (px - yy.at(-1))/PPM*M); };
  cal.style.height = y(t1) + "px"; cal.dataset.t0 = t0.getTime(); cal.dataset.t1 = t1.getTime();
  for (let h = new Date(t0); h < t1; h = new Date(h.getTime() + 3600000)) { const r = document.createElement("div"); r.className = "hr"; r.style.top = y(h) + "px"; r.textContent = hm(h); cal.append(r); }
  const linea = (d, cl, tx) => { if (!d || d < t0 || d > t1) return; const l = document.createElement("div"); l.className = "lin " + cl; l.style.top = y(d) + "px"; l.textContent = tx; cal.append(l); };
  // linee dei limiti: si ridisegnano anche durante il trascinamento (deadline in tempo reale, Cesare 10/12)
  const disegnaLimiti = () => { cal.querySelectorAll(".lin.fm,.lin.dl").forEach(x=>x.remove()); const L2 = limiti();
    if (L2) linea(L2.fine_max, "fm", "Fine max " + hm(L2.fine_max));
    deadline().forEach(d=>linea(d.entro, "dl", "Deadline " + (d.treno||"treno") + " " + hm(d.entro))); };
  disegnaLimiti();
  const provvisorio = (mod) => { const salv = S.seq.map(x=>[x, x.p_ini, x.p_fine, x.dur]); mod(); disegnaLimiti(); salv.forEach(([x,pi,pf,du])=>{ x.p_ini = pi; x.p_fine = pf; x.dur = du; }); }; linea(new Date(), "ora", "ora " + hm(new Date()));
  const ultFisso = Math.max(0, ...V.filter(v=>v.fisso).map(v=>v.fin.getTime()));
  let finPrec = 0; const EL = {}; // per spostare insieme le attività agganciate
  const ordV = V.slice().sort((p,q)=>p.ini-q.ini);
  // verso il basso: le successive attaccate (al massimo 2' di distacco) scendono insieme; quelle staccate vengono spinte solo se verrebbero coperte
  const spingi = (v, nuovaFine) => domino(ordV.slice(ordV.indexOf(v) + 1), v.fin.getTime(), nuovaFine);
  V.forEach(v=>{
    const sov = v.ini.getTime() < finPrec; finPrec = Math.max(finPrec, v.fin.getTime()); // sovrapposta alla precedente: rientrata e segnata in rosso
    const a = v.a, b = document.createElement("div"); b.className = "blk" + (v.fisso ? " fis" : "") + (selCal===a.u ? " sel" : "") + (sov ? " sov" : ""); b.style.setProperty("--c", `var(${GR[gruppo(a.tipo)][1]})`);
    const dur = (v.fin - v.ini)/M, pos = (ini, d) => { b.style.top = y(ini) + "px"; b.style.height = Math.max(y(new Date(ini.getTime() + d*M)) - y(ini), MINH) + "px"; sm.textContent = hm(ini) + "–" + hm(new Date(ini.getTime() + d*M)) + " · " + Math.round(d) + "'"; };
    const ic = document.createElement("span"); ic.className = "ico"; ic.innerHTML = iconaDi(a); const bt = document.createElement("span"); bt.className = "bt"; const nb = document.createElement("b"); nb.textContent = nomeDi(a); const sm = document.createElement("small"); bt.append(nb, sm);
    const rs = document.createElement("span"); rs.className = "rs"; rs.setAttribute("aria-hidden","true"); b.append(ic, bt, rs); pos(v.ini, dur); cal.append(b); EL[a.u] = {pos, dur};
    b.setAttribute("aria-label", nomeDi(a) + " " + sm.textContent);
    if (v.fisso) { b.addEventListener("click", ev=>menuBlk(b, a, v.i, ev.clientX, ev.clientY)); return; }
    let cat = []; const altri = V.filter(o=>o!==v && !(o.ini > v.ini && !o.fisso));
    const trascina = (e, modo) => {
      e.preventDefault(); e.stopPropagation(); calDrag = true; try { b.setPointerCapture(e.pointerId); } catch(_) {}
      const y0 = e.clientY; let mosso = false, nIni = v.ini, nDur = dur;
      const muovi = ev => { const dy = ev.clientY - y0; if (Math.abs(ev.clientY - y0) > 5) { mosso = true; b.classList.add("drag"); } if (!mosso) return;
        if (modo === "sposta") { nIni = r5(yInv(y(v.ini) + dy));
          for (const o of altri) { const dopo = o.fin.getTime() + M, prima = o.ini.getTime() - M - nDur*M; // aggancio alla vicina (come nei calendari)
            if (Math.abs(nIni - dopo) <= 4*M) { nIni = new Date(dopo); break; } if (Math.abs(nIni - prima) <= 4*M) { nIni = new Date(prima); break; } }
          const min = Math.max(+cal.dataset.t0, ultFisso ? ultFisso + M : 0), max = +cal.dataset.t1 - nDur*M; nIni = new Date(Math.min(max, Math.max(min, nIni.getTime()))); }
        else { nDur = Math.max(5, Math.round((yInv(y(v.fin) + dy) - v.ini)/M/5)*5); const fine = v.ini.getTime() + nDur*M;
          for (const o of altri) { const lim = o.ini.getTime() - M; if (o.ini > v.ini && Math.abs(fine - lim) <= 4*M) { nDur = Math.max(1, (lim - v.ini.getTime())/M); break; } } }
        pos(nIni, nDur);
        cat.forEach(([o])=>EL[o.a.u].pos(o.ini, EL[o.a.u].dur));
        cat = spingi(v, nIni.getTime() + nDur*M); cat.forEach(([o, ni])=>EL[o.a.u].pos(ni, EL[o.a.u].dur));
        provvisorio(()=>{ a.p_ini = nIni.toISOString(); a.dur = Math.round(nDur); a.p_fine = new Date(nIni.getTime() + a.dur*M).toISOString();
          cat.forEach(([o, ni])=>{ o.a.p_ini = ni.toISOString(); o.a.p_fine = new Date(ni.getTime() + (+o.a.dur||5)*M).toISOString(); }); }); };
      const fine = () => { b.removeEventListener("pointermove", muovi); b.removeEventListener("pointerup", fine); b.removeEventListener("pointercancel", fine); calDrag = false;
        if (!mosso) { menuBlk(b, a, v.i, e.clientX, y0); return; } // un tocco apre il menu dell'attività (Apri, Elimina) proprio sotto il dito
        cat.forEach(([o, ni])=>{ o.a.p_ini = ni.toISOString(); o.a.p_fine = new Date(ni.getTime() + (+o.a.dur||5)*M).toISOString(); });
        a.p_ini = nIni.toISOString(); a.dur = Math.round(nDur); a.p_fine = new Date(nIni.getTime() + a.dur*M).toISOString(); riordina(); salvaB(); renderTutto(); };
      b.addEventListener("pointermove", muovi); b.addEventListener("pointerup", fine); b.addEventListener("pointercancel", fine);
    };
    b.addEventListener("pointerdown", e=>trascina(e, "sposta")); rs.addEventListener("pointerdown", e=>trascina(e, "durata"));
  });
  $("slitta").hidden = true;
  // pressione prolungata in uno spazio vuoto: finestra per inserire una nuova attività a quell'ora (Cesare 10/12)
  cal.oncontextmenu = e => e.preventDefault();
  cal.onpointerdown = e => {
    if (e.target.closest(".blk") || e.target.closest(".ins") || e.target.closest(".bm")) return;
    const x0 = e.clientX, y0 = e.clientY, r = cal.getBoundingClientRect();
    const tm = setTimeout(()=>{ pulisci(); apriIns(r5(yInv(y0 - r.top)), y0 - r.top); }, 550);
    const mv = ev => { if (Math.hypot(ev.clientX-x0, ev.clientY-y0) > 10) pulisci(); };
    const pulisci = () => { clearTimeout(tm); cal.removeEventListener("pointermove", mv); cal.removeEventListener("pointerup", pulisci); cal.removeEventListener("pointercancel", pulisci); };
    cal.addEventListener("pointermove", mv); cal.addEventListener("pointerup", pulisci); cal.addEventListener("pointercancel", pulisci);
  };
  function menuBlk(b, a, i, cx, cy){
    document.querySelectorAll(".bm,.bmVelo").forEach(x=>x.remove()); const m = document.createElement("div"); m.className = "bm";
    // (12/12, bug segnalato da Cesare) il menu si apre al rilascio del dito, con Elimina proprio sotto: il "click" che il telefono manda subito dopo
    // un tocco veloce finiva su Elimina e cancellava l'attività. I tasti del menu ignorano i click nei primi 400 ms.
    const aperto = frOraVera(), presto = () => frOraVera() - aperto < 400;
    // velo trasparente su tutta la pagina: con il menu aperto niente si muove; un tocco ovunque fuori dal menu lo chiude senza cambiare nulla
    const velo = document.createElement("div"); velo.className = "bmVelo"; const chiudi = ev => { ev.preventDefault(); ev.stopPropagation(); m.remove(); velo.remove(); };
    velo.addEventListener("pointerdown", chiudi); velo.addEventListener("click", ev=>{ ev.preventDefault(); ev.stopPropagation(); }); velo.addEventListener("touchmove", ev=>ev.preventDefault(), {passive:false}); document.body.append(velo);
    const ap = document.createElement("button"); ap.className = "sm go"; ap.textContent = "Apri"; ap.addEventListener("click", ev=>{ ev.stopPropagation(); if (presto()) return; sel = i; location.hash = "attivita"; });
    const del = document.createElement("button"); del.className = "sm x"; del.append(icona("x"), "Elimina"); del.disabled = a.stato==="corso";
    // (12/12, Cesare) due tocchi nello stesso punto aprono l'attività; per eliminare si tocca Elimina, che sta di lato
    del.addEventListener("click", ev=>{ ev.stopPropagation(); if (presto()) return; S.seq.splice(i,1); salvaB(); renderTutto(); });
    const r = cal.getBoundingClientRect(), x = cx != null ? cx - r.left : r.width/2, sx = x < r.width/2; // Apri centrato sotto il dito, Elimina dalla parte libera
    if (sx) m.append(ap, del); else m.append(del, ap); // (12/12, Cesare) sotto il pollice c'è Apri, non Elimina: più sicuro
    const W = 6+84+6+124+6, offE = sx ? 6+62 : 6+84+6+62; m.style.left = Math.max(0, Math.min(r.width - W, x - offE)) + "px"; m.style.right = "auto"; m.style.width = W + "px";
    const top = cy != null ? cy - r.top - 24 : parseFloat(b.style.top);
    m.style.top = Math.max(0, Math.min(top, parseFloat(cal.style.height) - 52)) + "px"; m.addEventListener("pointerdown", ev=>ev.stopPropagation()); cal.append(m);
  }
  function apriIns(ora, top){
    cal.querySelectorAll(".ins,.insMk").forEach(x=>x.remove());
    const mk = document.createElement("div"); mk.className = "lin insMk"; mk.style.top = top + "px"; mk.textContent = hm(ora); cal.append(mk);
    const f = document.createElement("div"); f.className = "ins"; f.style.top = Math.min(Math.max(0, top - 10), parseFloat(cal.style.height) - 150) + "px";
    const tt = document.createElement("div"); tt.className = "insT"; tt.textContent = "Nuova attività alle " + hm(ora);
    const s = document.createElement("select"); s.innerHTML = $("aT").innerHTML; s.setAttribute("aria-label","Tipo di attività");
    const ok = document.createElement("button"); ok.className = "go sm"; ok.textContent = "Aggiungi";
    const no = document.createElement("button"); no.className = "sm"; no.textContent = "Annulla"; no.addEventListener("click", ()=>{ f.remove(); mk.remove(); });
    ok.addEventListener("click", ()=>{
      const V = voci(); let ini = ora;
      const prec = V.filter(v=>v.fin && v.fin <= new Date(ora.getTime() + 5*M) && v.ini < ora).sort((p,q)=>q.fin-p.fin)[0];
      if (prec && Math.abs(ora - prec.fin) <= 5*M) ini = new Date(prec.fin.getTime() + M); // vicino alla fine della precedente: si aggancia
      const x = nuova(s.value, prec ? prec.a : null, "dopo"); Object.assign(x, {p_ini: ini.toISOString(), p_fine: new Date(ini.getTime() + x.dur*M).toISOString()});
      S.seq.push(x); riordina(); salvaB(); renderTutto(); });
    const b = document.createElement("div"); b.className = "insB"; b.append(ok, no);
    f.append(tt, s, b); cal.append(f); s.focus();
  }
}
function riordina(){ // le attività programmate si rimettono in ordine di orario (le fatte e quella in corso restano al loro posto)
  const V = voci(), posti = V.filter(v=>!v.fisso).map(v=>v.i), prog = V.filter(v=>!v.fisso).sort((x,z)=>(x.ini||0)-(z.ini||0)).map(v=>v.a);
  const nuovo = S.seq.slice(); posti.forEach((p,k)=>{ nuovo[p] = prog[k]; }); S.seq = nuovo;
}
// "Slitta le successive": sposta di N minuti l'attività scelta e tutte le programmate dopo di lei
function slitta(u, n){
  const V = voci(), k = V.findIndex(v=>v.a.u===u); if (k<0) return;
  V.slice(k).forEach(v=>{ if (v.fisso || !v.ini) return; const a = v.a, ini = new Date(v.ini.getTime() + n*M); a.p_ini = ini.toISOString(); a.p_fine = new Date(ini.getTime() + (+a.dur||5)*M).toISOString(); });
  salvaB(); renderTutto();
}
function renderSlitta(){
  const s = $("slitta"), v = voci().find(x=>x.a.u===selCal); s.textContent = "";
  if (!v || v.fisso) { s.hidden = true; return; } s.hidden = false;
  const tx = document.createElement("span"); tx.className = "sT"; tx.innerHTML = "Slitta <b></b> e tutte le successive:"; tx.querySelector("b").textContent = nomeDi(v.a) + " (" + hm(v.ini) + ")"; s.append(tx);
  [-15,-5,-1,1,5,15].forEach(n=>{ const b = document.createElement("button"); b.className = "sm"; b.textContent = (n>0?"+":"−") + Math.abs(n) + "'"; b.addEventListener("click", ()=>slitta(selCal, n)); s.append(b); });
  const x = document.createElement("button"); x.className = "sm"; x.textContent = "Chiudi"; x.style.flex = "0 0 auto"; x.addEventListener("click", ()=>{ selCal = null; renderTutto(); }); s.append(x);
}
// (23/12, Cesare) minuti tra orario programmato ed effettivo (null se uno dei due manca o se sono di giorni diversi)

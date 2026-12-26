function renderTesta(){
  const now = new Date();
  const segs = S.seq.map(a=>({g:gruppo(a.tipo), m: a.stato==="fatta" ? Math.max(1,(D(a.fine)-D(a.inizio))/60000) : Math.max(1,+a.dur||5), k: a.stato==="fatta"?"f":a.stato==="corso"?"c":""}));
  const tot = segs.reduce((x,y)=>x+y.m,0)||1;
  const vistaA = location.hash === "#attivita"; // nella dashboard lo schemino evidenzia l'attività che si sta guardando
  $("strip").classList.toggle("evid", vistaA && S.seq.length>0); $("strip").classList.toggle("chiuso", concluso());
  $("strip").innerHTML = segs.map((s,k)=>`<i class="${s.k}${vistaA && k===sel ? " sel" : ""}" style="width:${(100*s.m/tot).toFixed(2)}%;background:var(${GR[s.g][1]})"></i>`).join("");
  const sg = $("strip").children[sel], mk = $("stripMk");
  if (vistaA && sg) { mk.hidden = false; mk.style.left = (sg.offsetLeft + sg.offsetWidth/2) + "px"; } else mk.hidden = true;
  const lim = $("lim"); lim.textContent = "";
  const add = (t, v, cls) => { const s=document.createElement("span"); s.textContent=t+" "; const b=document.createElement("b"); b.textContent=v; if(cls) b.className=cls; s.append(b); lim.append(s); };
  if (modifica && location.hash !== "#attivita") { // in modifica la scelta compare proprio qui, al posto del valore
    const sp = document.createElement("span"); sp.textContent = "Equipaggio ";
    const se = document.createElement("select"); se.className = "mecsel"; se.setAttribute("aria-label","Modulo di equipaggio");
    impDi(S.data).equipaggi.forEach(e=>{ const o = document.createElement("option"); o.textContent = e.nome; se.append(o); }); se.value = mecDi(); se.addEventListener("change", ()=>cambiaMec(se.value));
    sp.append(se); lim.append(sp);
  } else add("Equipaggio", mecDi());
  const LM = limiti();

  const ante = document.body.classList.contains("soloR"); // (25/12, Cesare) prima dell'inizio: niente fine prevista, la fine max sta tra parentesi dopo la programmata
  if (LM && !ante) { add("Fine max", hm(LM.fine_max)); }
  const fp = S.seq.length && !ante ? finePrevista(now, true) : null;
  if (fp) { const fm = LM ? LM.fine_max : null; add(concluso() ? "Fine servizio" : "Fine prevista", hm(fp), fm ? (fp>fm?"bad":"good") : ""); }
  const RF = rifDi(S);
  const vistaT = location.hash !== "#attivita" && location.hash !== "#indennita" && location.hash !== "#mese" && location.hash !== "#settimana";
  if (vistaT && modifica) { // (Cesare 12/12) inizio e fine programmati sempre qui nella scheda Turno; (Cesare 13/12) modificabili solo dopo "Modifica turno"
    const r = RF || progPiano(S.seq), sp = document.createElement("span"); sp.className = "rifEd"; sp.textContent = "Programmato ";
    const mk = (v, lab) => { const x = document.createElement("input"); x.type = "time"; x.className = "rifT"; x.value = v ? hm(D(v)) : ""; x.setAttribute("aria-label", lab); return x; };
    const xi = mk(r ? r.inizio : oraIni, "Inizio programmato del turno"), xf = mk(r && r.fine, "Fine programmata del turno");
    const cambia = () => { if (!xi.value) return; if (!haOrari() || inFila()) { const fila = haOrari(); oraIni = oraSu(new Date(dataDi(S.data) + "T12:00"), xi.value); if ((conOrari || fila) && S.seq.length) { if (fila) S.seq.forEach(a=>{ a.p_ini = a.p_fine = null; }); if (xf.value && (RF || xf.dataset.tua)) { const f = oraSu(new Date(oraIni.getTime() + 6*3600000), xf.value); if (f > oraIni) S.rif = {inizio:oraIni.toISOString(), fine:f.toISOString()}; } mettiOrari(); renderTutto(); return; } }
      if (!xf.value) return; const b0 = r && r.inizio ? D(r.inizio) : new Date(dataDi(S.data) + "T12:00");
      const i = oraSu(b0, xi.value), f = oraSu(new Date(i.getTime() + 6*3600000), xf.value); if (f <= i) return;
      S.rif = {inizio:i.toISOString(), fine:f.toISOString()}; salvaB(); renderTesta(); };
    xi.addEventListener("change", cambia); xf.addEventListener("change", ()=>{ xf.dataset.tua = 1; cambia(); }); // la fine calcolata dalle attività non si fissa da sola
    sp.append(xi, document.createTextNode("–"), xf); lim.append(sp);
  } else { const r = RF || (vistaT ? progPiano(S.seq) : null);
    if (r) add(vistaT ? "Programmato" : "Turno", hm(D(r.inizio)) + "-" + hm(D(r.fine))); else add("Programmato", "non caricato");
    if (ante && LM) { const m = document.createElement("b"); m.textContent = hm(LM.fine_max); if (r && D(r.fine) > LM.fine_max) m.className = "bad"; const t = document.createElement("span"); t.className = "maxP"; t.append("(max ", m, ")"); lim.lastChild.append(" ", t); } }
}

// pressione prolungata (450 ms) su un'attività: si stacca e si trascina; al rilascio il nuovo ordine viene salvato
let drag = null, trascinato = false;
let premuto = false;
function inizioPressione(e, li, subito){
  if (e.button && e.button !== 0) return;
  if (subito) e.preventDefault();
  const x0 = e.clientX, y0 = e.clientY; premuto = true;
  const stacca = ()=>{ drag = {li, id:e.pointerId}; $("seq").classList.add("trascina"); li.classList.remove("press"); li.classList.add("drag"); try { navigator.vibrate && navigator.vibrate(30); } catch(_) {} };
  const timer = subito ? (stacca(), 0) : setTimeout(stacca, 450);
  li.classList.add("press");
  const muovi = ev => {
    if (!drag) { if (Math.hypot(ev.clientX-x0, ev.clientY-y0) > 8) fine(false); return; }
    ev.preventDefault();
    const ol = $("seq"), altri = [...ol.children].filter(c=>c!==li && c.dataset.u);
    const dopo = altri.find(c=>{ const r = c.getBoundingClientRect(); return ev.clientY < r.top + r.height/2; });
    if (dopo) { if (li.nextSibling !== dopo) ol.insertBefore(li, dopo); } else if (ol.lastChild !== li) ol.append(li);
    if (ev.clientY < 70) window.scrollBy(0,-12); else if (ev.clientY > innerHeight-50) window.scrollBy(0,12);
  };
  const fine = (salvaOrdine) => {
    clearTimeout(timer); li.classList.remove("press");
    removeEventListener("pointermove", muovi); removeEventListener("pointerup", su); removeEventListener("pointercancel", annulla);
    if (drag && salvaOrdine) {
      const ordine = [...$("seq").children].map(c=>c.dataset.u).filter(Boolean);
      const u = li.dataset.u, da = S.seq.findIndex(x=>x.u===u), a = ordine.indexOf(u);
      trascinato = true; setTimeout(()=>{ trascinato = false; }, 400);
      if (da >= 0 && a >= 0 && sposta(da, a)) { salvaB(); msg(""); }
    }
    drag = null; premuto = false; $("seq").classList.remove("trascina"); renderTutto();
  };
  const su = () => fine(true), annulla = () => fine(false);
  addEventListener("pointermove", muovi, {passive:false}); addEventListener("pointerup", su); addEventListener("pointercancel", annulla);
}
// mentre si trascina, il dito non fa scorrere la pagina
addEventListener("touchmove", e=>{ if (drag) e.preventDefault(); }, {passive:false});

// "+" tra un'attività e l'altra (sopra la prima e sotto l'ultima): apre la scelta del tipo e inserisce in quel punto
function varco(k){
  const g = document.createElement("li"); g.className = "gap";
  const b = document.createElement("button"); b.className = "piu"; b.textContent = "+";
  b.setAttribute("aria-label", k===0 ? "Aggiungi un'attività prima della prima" : k===S.seq.length ? "Aggiungi un'attività in fondo" : "Aggiungi un'attività tra la "+k+" e la "+(k+1));
  b.addEventListener("click", ()=>{
    const f = document.createElement("div"); f.className = "add"; const s = document.createElement("select"); s.innerHTML = $("aT").innerHTML; s.setAttribute("aria-label","Tipo di attività");
    const ok = document.createElement("button"); ok.className = "go sm"; ok.textContent = "Aggiungi";
    const no = document.createElement("button"); no.className = "sm"; no.textContent = "Annulla"; no.addEventListener("click", ()=>renderTutto());
    ok.addEventListener("click", ()=>{ S.seq.splice(k, 0, k===0 ? nuova(s.value, S.seq[0], "prima") : nuova(s.value, S.seq[k-1], "dopo")); salvaB(); renderTutto(); });
    f.append(s, ok, no); g.replaceChildren(f); s.focus();
  });
  g.append(b); return g;
}
// (25/12, Cesare) scelta "Senza orari" / "Con gli orari" in Modifica turno. null = da sola: con gli orari se il turno ne ha. Senza orari li nasconde soltanto, non li cancella
let conOrari = null, oraIni = null; // oraIni = inizio scritto in Programmato per un turno ancora senza orari, anche senza la fine
const haOrari = () => voci().some(v=>v.ini), inizioT = () => { const r = rifDi(S); return oraIni || (r ? D(r.inizio) : new Date(dataDi(S.data) + "T06:00")); }; // senza inizio scritto: dalle 6, poi si trascina
function mettiOrari(){ if (!S.seq.length || haOrari()) return; ricalcola(0, S.seq.length - 1, inizioT()); salvaB(); }
// turno nato in questa modifica e ancora tutto in fila (niente trascinato): se cambia l'inizio scritto, la fila lo segue
const inFila = () => S.seq.length > 0 && !JSON.parse(base || "[]").some(a=>a.p_ini || a.inizio) && S.seq.every((a, i)=>a.stato === "prog" && a.p_ini && (!i || D(a.p_ini) - fineDi(S.seq[i-1]) === 60000));
let selCal = null, calDrag = false;
const LOCO = ''; // (12/12, Cesare) niente locomotiva di un'impresa
const PPM = 1.4; // pixel per minuto nel calendario
// (15/12, Cesare) una fase chiusa non può durare meno di 1' senza conferma: il primo tocco avvisa, il secondo (entro 6 s) conferma
let confBreve = null;
function breveOk(a, t, chi){
  if (!a || !a.inizio || !t || t - D(a.inizio) >= 60000) return true;
  const ora = frOraVera(); if (confBreve && confBreve.u === a.u && confBreve.chi === chi && ora - confBreve.t < 6000) { confBreve = null; return true; }
  confBreve = {u:a.u, chi, t:ora}; const tx = nomeDi(a) + " durerebbe meno di 1' (" + hm(D(a.inizio)) + "–" + hm(t) + "). Se è giusto, tocca di nuovo entro 6 secondi.";
  msg(tx); const v = $("avv1"); v.textContent = tx; v.hidden = false; clearTimeout(v._t); v._t = setTimeout(()=>{ v.hidden = true; }, 6000); return false; }
// (25/12, Cesare) un solo turno in corso alla volta. In corso = ha un'attività partita e non finita; se i dati ne hanno più di uno vale l'ultimo partito
function turnoInCorso(tranne){ let k = null, t = -Infinity; const v = (d, s) => { if (d === tranne || !s || s.assenza || s.chiuso) return; for (const a of s.seq || []) if (a.stato === "corso" && a.inizio && +D(a.inizio) > t) { t = +D(a.inizio); k = d; } };
  const ap = S && !S.cassa && !modifica ? S.data : null; if (ap) v(ap, S);
  for (let i = 0; i < localStorage.length; i++) { const c = localStorage.key(i), m = /^turno\.v2\.(\d{4}-\d\d-\d\d(?:~2)?)$/.exec(c || ""); if (!m || m[1] === ap) continue; const r = localStorage.getItem(c); if (!r.includes('"corso"')) continue; try { v(m[1], JSON.parse(r)); } catch(e) {} }
  return k; }
function altroInCorso(){ // true = c'è già un altro turno in corso: questo non parte, e si dice quale chiudere
  if (frSim || !S || S.cassa || inCorso() >= 0) return false; const k = turnoInCorso(S.data); if (!k) return false;
  const tx = "È già in corso il turno di " + giornoIt(k) + ": chiudilo prima di iniziare questo.", v = $("avv1"), b = document.createElement("button"); msg(tx);
  b.type = "button"; b.className = "sm"; b.textContent = "Apri quel turno"; b.addEventListener("click", ()=>{ v.hidden = true; msg(""); vaiTurno(k); });
  v.textContent = tx; v.append(b); v.hidden = false; clearTimeout(v._t); v._t = setTimeout(()=>{ v.hidden = true; }, 15000); return true; }
const M = 60000, r5 = d => new Date(Math.round(d.getTime()/(5*M))*5*M);
// (12/12, Cesare) EFFETTO DOMINO: se un'attività finisce più tardi, le programmate dopo slittano in avanti,
// ma ogni spazio vuoto tra due attività assorbe il ritardo (lo spostamento cala di quanto è lo spazio) finché è tutto assorbito.
// Il distacco di 0-1' tra attività attaccate resta com'era. Si ferma alla prima attività fatta o in corso.
// seguenti: voci (ini, fin, fisso) in ordine di orario dopo quella cambiata; fo/fn: sua fine vecchia e nuova (ms). Ritorna [[voce, nuovo inizio]].
function domino(seguenti, fo, fn){
  const out = [];
  for (const o of seguenti) { if (o.fisso || !o.ini || !o.fin) break; if (!(fn > fo)) break;
    const ini = o.ini.getTime(), dur = o.fin.getTime() - ini, resta = Math.min(Math.max(ini - fo, 0), M), ni = Math.max(ini, fn + resta);
    if (ni <= ini) break; out.push([o, new Date(ni)]); fo = ini + dur; fn = ni + dur; }
  return out;
}
// lo stesso sui dati: da chiamare dopo aver cambiato durata o inizio programmato di a (fo = la sua fine prima della modifica)
function dominoDopo(a, fo){
  const V = voci().filter(v=>v.ini && v.fin).sort((p,q)=>p.ini-q.ini), v = V.find(x=>x.a===a); if (!v || !fo) return 0;
  const sp = domino(V.slice(V.indexOf(v) + 1), fo.getTime(), v.fin.getTime());
  sp.forEach(([o, ni])=>{ o.a.p_ini = ni.toISOString(); o.a.p_fine = new Date(ni.getTime() + (+o.a.dur||5)*M).toISOString(); });
  return sp.length;
}
function voci(){ // orari di ogni attività per il calendario: quelle senza orario si mettono in fila dopo la precedente
  let prec = null;
  return S.seq.map((a,i)=>{ let ini = iniDi(a); if (!ini && prec) ini = new Date(prec.getTime() + M); const dur = +a.dur || 5;
    let fin = ini ? (a.stato==="fatta" || a.stato==="corso" ? fineDi(a) : new Date(ini.getTime() + dur*M)) : null; if (ini && (!fin || fin <= ini)) fin = new Date(ini.getTime() + dur*M);
    if (fin) prec = fin; return {a, i, ini, fin, fisso: a.stato!=="prog"}; });
}

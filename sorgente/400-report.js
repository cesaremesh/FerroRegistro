// ===== (23/12, Cesare) REPORT NORMATIVA: irregolarità divise per turno, con i riferimenti, e testo pronto da copiare. =====
// Le regole sono le stesse degli avvisi: qui si aggiungono quelle del singolo turno (lavoro, condotta, fine max, pausa) a quelle tra più giorni (controlli()).
// limiti(), oltreLimiti() e gli altri calcoli leggono il turno aperto (S, PRG): conTurno li fa girare su un altro turno senza aprirlo.
function conTurno(s, p, fn){ const s0 = S, p0 = PRG; S = s; PRG = p && p.attivita ? p : null; try { return conGiorno(s && s.data, fn); } finally { S = s0; PRG = p0; } }
function irrTurno(k){ // -> {V: [{k, g, t, cit}], dubbio: orari da controllare (testo) o ""}
  const {s, p} = giornoDati(k), no = {V:[], dubbio:""}; if (s && s.assenza) return no;
  let T = s && s.seq && s.seq.length ? s : null; if (!T && !(s && s.svuotato) && p && p.attivita && p.attivita.length) T = Object.assign({}, s || vuoto(k), {data:k, seq:p.attivita.map(daProg)});
  if (!T) return no;
  return conTurno(T, p, ()=>{ const out = []; let dubbio = "";
    oltreLimiti().forEach(([t, c])=>out.push([t, c])); const of = oltreFine(); if (of) out.push(of);
    const b = bloccoDi(k), LM = limiti(), mp = mancaPausa();
    if (b && b.dubbio) dubbio = "gli orari effettivi superano 24 ore";
    else if (b && b.conc && LM && b.fin > LM.fine_max) out.push(["Servizio finito oltre la fine max: alle " + hm(b.fin) + ", fine max " + hm(LM.fine_max) + " (+" + mins((b.fin - LM.fine_max)/M) + ")", citaFine() + " e 2.8.3"]);
    if (mp && mp.lunga) dubbio = dubbio || nomeDi(mp.lunga.a) + " dura più di 16 ore";
    else if (mp) out.push([mins((mp.a - mp.da)/M) + " di lavoro senza pausa, dalle " + hm(mp.da) + " alle " + hm(mp.a) + " (pausa oltre le 6 ore continuative)", "CCNL 22/05/2025, art. 27 p. 2.6 e 1.12"]);
    return {V: out.map(([t, cit])=>({k, g:dataDi(k), t, cit, a:null, r:null})), dubbio}; }); }
// i limiti si possono cambiare nelle impostazioni (accordo aziendale): se non sono quelli del CCNL il report lo dice
function limitiCambiati(){ const base = moduliSez(IMP.sezione, IMP.ruolo), G0 = giorniSez(IMP.sezione, IMP.ruolo), G = IMP.giorni || G0, X = ["lavoro", "fine", "condotta", "continua"];
  return Object.keys(G0).some(c=>(G[c] || 0) !== (G0[c] || 0)) || IMP.equipaggi.some(e=>{ const b = base.find(x=>x.nome === e.nome); return !b || ["diurno", "notturno"].some(f=>X.some(c=>(e[f][c] || 0) !== (b[f][c] || 0))); }); }
const repProfilo = () => ["CCNL Mobilità/Area AF 22/05/2025", sezDi().nome, RUOLI[IMP.ruolo] || IMP.ruolo, IMP.impresa].filter(Boolean).join(" · ");
const repConta = (n, m) => n + " irregolarità" + (m ? " in " + m + (m === 1 ? " turno" : " turni") : "");
function repTurno(k){ const b = bloccoDi(k), {s, p} = giornoDati(k), mec = conGiorno(k, ()=>equip((s && s.mec) || (p && p.mec)).nome); // intestazione di un turno
  return giornoIt(k).replace(" (2° turno)", "") + " " + dataDi(k).slice(0, 4) + (nTurno(k) === 2 ? " (2° turno)" : "") + (b ? ", " + hm(b.ini) + "-" + hm(b.fin) : "") + "\n" + [b && b.codice ? "Turno " + b.codice : "", mec, b && b.conc && !b.dubbio ? "orari effettivi" : "orari programmati"].filter(Boolean).join(" · "); }
const repFine = R => { const n = R.gruppi.reduce((x, g)=>x + g.V.length, 0); R.n = n; R.testa = [conGiorno(R.g, repProfilo)]; if (conGiorno(R.g, limitiCambiati)) R.testa.push("Alcuni limiti sono quelli impostati nell'app (accordo aziendale), diversi dal CCNL."); return R; };
function repMese(mese){ // {titolo, testa, gruppi:[{h, V}], avvisi}
  const [y, m] = mese.split("-").map(Number), kP = mese + "-01", kU = kDi(new Date(y, m, 0)), BL = blocchiCtl(kPiu(kP, -21), kPiu(kU, 21)), V = controlli(BL).filter(v=>v.g.startsWith(mese)), avvisi = [], gruppi = [];
  let nT = 0; BL.filter(b=>!b.ass && meseDi(b) === mese).forEach(b=>{ nT++; const I = irrTurno(b.k), L = I.V.concat(V.filter(v=>v.k === b.k)); if (I.dubbio) avvisi.push(giornoIt(b.k) + ": orari da controllare (" + I.dubbio + ")"); if (L.length) gruppi.push({h:repTurno(b.k), k:b.k, V:L.map(v=>[v.t, v.cit])}); });
  (PER || []).filter(p=>p.dal > kP && p.dal <= kU).forEach(p=>avvisi.push("Dal " + perData(p.dal) + " valgono valori nuovi: ogni turno è controllato con quelli del suo giorno.")); const R = repFine({g:kU, titolo:"Report normativa " + MESI[m-1] + " " + y, gruppi, avvisi}); { const A = [...new Set(AV.filter(r=>avDal(r) <= kU && avAl(r) >= kP && avPer(r, kU)).map(r=>r.nome))]; if (A.length) R.testa.push("Accordi in vigore considerati: " + A.join(", ") + "."); } R.esito = R.n ? repConta(R.n, gruppi.length) : nT ? "Nessuna irregolarità trovata in " + nT + (nT === 1 ? " turno" : " turni") : "Nessun turno in questo mese"; return R; }
// report di un turno in cassaforte: regole del turno da solo e, a parte, quelle con i turni vicini del Mese se lo si mette nella sua data
function irrCassa(kc){
  const solo = irrTurno(kc), B = bloccoDi(kc); if (!B) return {solo:solo.V, vicini:[], tutte:solo.V, dubbio:solo.dubbio};
  const g = dataDi(kc), m0 = g.slice(0, 7) + "-01", mf = d0Di(m0); mf.setMonth(mf.getMonth() + 1); mf.setDate(0); const BL = blocchiCtl(kPiu(m0, -21), kPiu(kDi(mf), 21)), prima = controlli(BL);
  const uguale = BL.find(b=>!b.ass && dataDi(b.k) === g && +b.pIni === +B.pIni && +b.pFin === +B.pFin); let vicini;
  if (uguale) vicini = prima.filter(v=>v.k === uguale.k || v.a === uguale.k).map(v=>Object.assign({}, v, {k: v.k === uguale.k ? kc : v.k, a: v.a === uguale.k ? kc : v.a})); // è lo stesso turno del Mese: valgono i suoi controlli (RFR compresi)
  else { const c0 = new Set(prima.map(v=>v.k + v.t)); vicini = controlli(BL.filter(b=>dataDi(b.k) !== g).concat(bloccoVivo(B)).sort((a, b)=>a.ini - b.ini)).filter(v=>v.k === kc || v.a === kc || !c0.has(v.k + v.t)); }
  return {solo:solo.V, vicini, tutte:solo.V.concat(vicini), dubbio:solo.dubbio}; }
function repCassa(c){ const k = caK(c), I = irrCassa(k), g = giornoIt(c.data), gruppi = [], riga = v=>[fraseIrr(v, k), v.cit];
  if (I.solo.length) gruppi.push({h:repTurno(k), V:I.solo.map(riga)});
  if (I.vicini.length) gruppi.push({h:"Con i turni vicini del Mese\nSe il turno va in " + g, V:I.vicini.map(riga)});
  const R = repFine({g:c.data, titolo:"Report normativa: " + caNome(c), gruppi, avvisi: I.dubbio ? ["Orari da controllare (" + I.dubbio + ")"] : []});
  R.esito = R.n ? repConta(R.n) : bloccoDi(k) ? "Nessuna irregolarità trovata, né nel turno né con i turni vicini del Mese" : "Il turno non ha ancora attività con un orario"; if (!I.solo.length && I.vicini.length) R.testa.push(repTurno(k).replace("\n", " · ")); return R; }
const repTesto = R => [R.titolo.toUpperCase(), ...R.testa, R.esito].join("\n") + "\n" + R.gruppi.map(g=>{ const h = g.h.charAt(0).toUpperCase() + g.h.slice(1); return "\n" + h + "\n" + g.V.map(([t, c], i)=>(i + 1) + ". " + t + "\n   Rif.: " + c).join("\n") + "\n"; }).join("");
let repOra = null;
function repApri(R){ repOra = R; const C = $("dRepC"); C.textContent = ""; const el = (t, cl, tx) => { const e = document.createElement(t); if (cl) e.className = cl; e.textContent = tx; return e; };
  C.append(el("p", "repT", R.titolo)); R.testa.forEach(t=>C.append(el("p", "repS", t))); C.append(el("p", "repS", R.esito + "."));
  R.avvisi.forEach(t=>C.append(el("p", "repW", t + ". Correggi gli orari prima di segnalare: questa riga non si copia.")));
  R.gruppi.forEach(g=>{ const [h, sub] = g.h.split("\n"), d = el("div", "repG", ""), v = el("div", "gMP", ""); d.append(el("h3", "", h)); if (sub) d.append(el("p", "repS", sub));
    g.V.forEach(([t, c])=>{ const r = el("div", "", t); r.append(el("small", "", c)); v.append(r); }); d.append(v); C.append(d); });
  $("bRepOk").textContent = "Copia"; $("bRepOk").hidden = !R.n; apriDlg($("dRep")); $("dRep").scrollTop = 0; }
async function copiaTesto(t, dove){ // dove = finestra aperta: il ripiego deve stare lì dentro
  try { await navigator.clipboard.writeText(t); return true; } catch(e) {}
  const a = document.createElement("textarea"); a.value = t; a.readOnly = true; a.style.cssText = "position:fixed;left:0;top:0;opacity:0"; dove.append(a); a.select(); let ok = false; try { ok = document.execCommand("copy"); } catch(e) {} a.remove(); return ok; }
$("bRep").addEventListener("click", ()=>repApri(repMese(meseV)));
$("bRepX").addEventListener("click", ()=>$("dRep").close());
$("bRepOk").addEventListener("click", async ()=>{ const b = $("bRepOk"), ok = await copiaTesto(repTesto(repOra), $("dRep")); b.textContent = ok ? "Copiato" : "Copia non riuscita"; setTimeout(()=>{ b.textContent = "Copia"; }, 2500); });


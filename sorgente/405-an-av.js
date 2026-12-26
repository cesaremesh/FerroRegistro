// ===== (23/12, Cesare) ANALISI: dove nascono i ritardi e quanto durano davvero le attività. Solo turni conclusi di questo telefono, niente esce da qui. =====
// Programmato = turno importato com'era prima delle modifiche (S.orig o turno.prog); senza turno importato, gli orari programmati scritti nelle attività.
// Il ritardo di un turno cresce o cala da un orario al successivo: ogni minuto in più va all'attività (o all'attesa) in cui è nato, non a quelle dopo che lo ereditano.
const AN_MIN = 5, AN_ATT = ["Attesa", "Sosta di servizio"], AN_TOP = 6, anTutte = new Set(); // sotto AN_MIN casi: "pochi dati"
var anP = null, anR = null; // periodo {m: "30" | "90" | "anno" | "date", da, a}; ultimo risultato, per Copia
const anMed = L => { const v = L.slice().sort((x, y)=>x - y), n = v.length; return n ? (n % 2 ? v[(n - 1)/2] : (v[n/2 - 1] + v[n/2])/2) : 0; };
function anLuogo(n, rif, poi){ n = String(n || "").trim(); if (!n) return ""; const p = poi.find(q=>(rif && rif.id && q.id === rif.id) || q.nome === n); return p ? p.loc || p.nome : mpLuoghi[mpNorm(n)] || n; }
function anProg(s, p){ // attività effettiva -> {ini, fin} programmati, oppure null se non era in programma
  const di = x => { const i = D(x.p_ini), f = fineProg(x); return i && f && f > i ? {ini:i, fin:f} : null; }, M1 = new Map(), extra = x => /fuori programma|\bripresa\b/.test(x.note || "");
  if (!p || !p.attivita || !p.attivita.length) { s.seq.forEach(x=>{ if (!extra(x)) M1.set(x, di(x)); }); return M1; }
  const O = Array.isArray(s.orig) ? s.orig : [], perU = new Map(O.map(x=>[x.u, x]));
  if (s.seq.some(x=>perU.has(x.u))) { s.seq.forEach(x=>{ const o = perU.get(x.u); if (o && !extra(o)) M1.set(x, di(o)); }); return M1; }
  const L = p.attivita.map(daProg); s.seq.forEach(x=>{ if (extra(x)) return; const i = L.findIndex(o=>o && o.tipo === tipoN(x.tipo) && (!o.treno || !x.treno || o.treno === x.treno)); if (i >= 0) { M1.set(x, di(L[i])); L[i] = null; } }); return M1; }
function anDati(k0, k1){
  const R = {k0, k1, turni:0, dubbi:0, senza:0, nato:0, rec:0, natoAtt:0, attTot:0, linee:new Map(), loc:new Map(), ore:new Map(), att:new Map(), tempi:new Map()}, es = new Set(esempioGiorni()), poi = mpImp().poi || [];
  for (let g = k0; g <= k1; g = kPiu(g, 1)) for (const k of [g, id2(g)]) { if (es.has(k) || (frSim && k === frSim.k)) continue; const {s, p} = giornoDati(k); if (!concT(s) || (p && p.esempio)) continue; anTurno(R, s, p, poi); }
  for (const m of [R.linee, R.loc, R.ore, R.att]) for (const v of m.values()) { v.n = v.T.size; v.L = [...v.T.values()].filter(x=>x > 0); v.c = v.L.length; }
  return R; }
function anTurno(R, s, p, poi){
  const A = s.seq.filter(a=>a.stato === "fatta" && a.inizio && a.fine).sort((x, y)=>D(x.inizio) - D(y.inizio)), dur = a => Math.round((D(a.fine) - D(a.inizio))/M); if (!A.length) return;
  if (A.some(a=>dur(a) < 0 || dur(a) > 960) || D(A[A.length - 1].fine) - D(A[0].inizio) > 1440*M) { R.dubbi++; return; } // turno rimasto aperto o orari sbagliati
  R.turni++; const PR = anProg(s, p), pr = a => PR.get(a) || null, conP = A.some(pr); if (!conP) R.senza++;
  const voce = (mappa, ch, dati) => mappa.get(ch) || (mappa.set(ch, Object.assign({min:0, T:new Map()}, dati)), mappa.get(ch));
  const segna = (v, m) => { v.min += Math.max(0, m); v.T.set(R.turni, (v.T.get(R.turni) || 0) + Math.max(0, m)); }; // un turno = un caso: un solo turno storto non deve sembrare un'abitudine
  let qui = ""; const posti = new Map(A.map(a=>{ const g = gruppo(a.tipo), cl = baVale(a) && a.cop.l, da = (cl ? cl[0] : anLuogo(a.da, a.daRif, poi)) || qui, arr = cl ? cl[1] : anLuogo(a.a, a.aRif, poi); if (arr || da) qui = arr || da;
    return [a, siMuove(a.tipo) && !(da && mpNorm(da) === mpNorm(arr)) ? {g, tratta:true, nome:da && arr ? da + " → " + arr : "Tratta non scritta", ch:da && arr ? mpNorm(da) + ">" + mpNorm(arr) : "?"} : {g, nome:da || "Località non scritta", ch:da ? mpNorm(da) : "?"}]; }));
  const fascia = (t, m) => { const h = Math.floor(t.getHours()/4)*4; segna(voce(R.ore, h, {h, nome:pad(h) + "-" + pad(h + 4)}), m); };
  const attesa = (nome, q, tot, rit) => { const v = voce(R.att, nome + "|" + q.ch, {nome, dove:q.nome, tot:0, g:"attesa"}); v.tot += tot; R.attTot += tot; segna(v, rit); if (rit > 0) R.natoAtt += rit; };
  const perdita = (a, m) => { const q = posti.get(a), r = Math.max(0, m); if (m > 0) R.nato += m; else R.rec -= m; fascia(D(a.inizio), r);
    if (AN_ATT.includes(tipoN(a.tipo))) { attesa(tipoN(a.tipo), q, dur(a), r); return; }
    const f = Math.round(a.fermo || 0), rf = Math.min(f, r); if (f > 0) attesa("Treno fermo", q, f, rf); // tasto Fermo durante il viaggio
    const v = q.tratta ? voce(R.linee, q.g + "|" + q.ch, {nome:q.nome, g:q.g, tipi:{}}) : voce(R.loc, q.ch, {nome:q.nome, g:"attesa", tipi:{}}), t = tipoN(a.tipo); segna(v, r - rf); v.tipi[t] = (v.tipi[t] || 0) + r - rf; };
  if (conP) { const su = x => Math.max(0, x), nato = (x, y) => su(y) - su(x); let d = 0, U = [], ap = null; // d = ritardo del turno in quel momento; U = fuori programma da attribuire; ap = attività interrotta
    const dividi = m => { let r = su(m); for (const u of U) { const q = Math.min(r, dur(u)); perdita(u, q); r -= q; } U = []; if (m < 0) R.rec -= m; return r; };
    for (const a of A) { const nt = a.note || "", rotta = /\binterrotta\b/.test(nt), P = pr(a);
      if (ap && /\bripresa\b/.test(nt) && a.tipo === ap.tipo) { if (rotta) continue; const e = scarto(D(a.fine), pr(ap).fin); if (e != null) { const m = nato(d, e), r = dividi(m); perdita(ap, r); d = e; } ap = null; continue; }
      if (!P) { U.push(a); continue; }
      const i = scarto(D(a.inizio), P.ini), e = scarto(D(a.fine), P.fin); if (i == null || e == null) { U = []; ap = null; continue; }
      let r = dividi(nato(d, i)), un = 0; if (r === 1 && !rotta) { un = 1; r = 0; } /* il minuto di passaggio tra due attività non è un'attesa */ if (r > 0) { const q = posti.get(a), pa = q.tratta ? {nome:q.nome.split(" → ")[0], ch:q.ch.split(">")[0]} : q; R.nato += r; attesa("Prima di " + tipoN(a.tipo), pa, r, r); fascia(new Date(D(a.inizio) - r*M), r); }
      ap = null; d = i; if (rotta) { ap = a; continue; } perdita(a, nato(i, e) + un); d = e; }
    for (const u of U) { const e = d + dur(u); perdita(u, nato(d, e)); d = e; } } // fuori programma in fondo: allungano il servizio
  else for (const a of A) { const q = posti.get(a), f = Math.round(a.fermo || 0); if (AN_ATT.includes(tipoN(a.tipo))) attesa(tipoN(a.tipo), q, dur(a), 0); else if (f > 0) attesa("Treno fermo", q, f, 0); }
  for (const a of A) { const t = tipoN(a.tipo), q = posti.get(a), P = pr(a); if (AN_ATT.includes(t) || /\binterrotta\b|\bripresa\b/.test(a.note || "") || dur(a) < 1) continue;
    const ch = t + "|" + q.ch, v = R.tempi.get(ch) || (R.tempi.set(ch, {tipo:t, g:q.g, dove:q.nome, tratta:q.tratta, L:[]}), R.tempi.get(ch)); v.L.push({r:dur(a), p:P ? Math.round((P.fin - P.ini)/M) : null}); } }
const anA = l => (/^a/i.test(l) ? " ad " : " a ") + l;
const anMin = m => (m > 0 ? "+" : m < 0 ? "−" : "") + mins(Math.abs(m)), anCasi = n => n + (n === 1 ? " caso" : " casi"), anTur = n => n + (n === 1 ? " turno" : " turni");
function anElenchi(R){ // righe pronte per la pagina e per Copia: {t: titolo, s: dettaglio, v: valore, n: casi, brutto, g}
  const ord = (x, y)=>(y.n >= AN_MIN) - (x.n >= AN_MIN) || y.peso - x.peso, rit = (mappa, det) => [...mappa.values()].filter(v=>v.min > 0).map(v=>({t:v.nome, n:v.n, g:v.g, peso:v.min, v:anMin(v.min), brutto:true, s:["in ritardo " + v.c + (v.c === 1 ? " turno su " : " turni su ") + v.n, "di solito " + anMin(anMed(v.L))].concat(det ? det(v) || [] : []).join(" · ")})).sort(ord);
  const primo = v => { const T = Object.entries(v.tipi).filter(x=>x[1] > 0).sort((x, y)=>y[1] - x[1])[0]; return T ? ["soprattutto " + T[0]] : []; }, soloTipo = v => Object.keys(v.tipi).slice(0, 1);
  const tempi = [...R.tempi.values()].map(v=>{ const C = v.L.filter(x=>x.p), L = C.length ? C : v.L, r = Math.round(anMed(L.map(x=>x.r))), p = C.length ? Math.round(anMed(C.map(x=>x.p))) : null, d = p == null ? null : r - p;
    return {t:v.tipo + (v.tratta ? " " + v.dove : anA(v.dove)), n:L.length, g:v.g, peso:d == null ? -1e9 : d*L.length, v:d == null ? mins(r) : d ? anMin(d) : "0'", brutto:d > 0, buono:d != null && d <= 0, s:(p == null ? "senza programmato" : "previsti " + mins(p)) + " · reali " + mins(r) + " · " + anCasi(L.length)}; })
    .map(x=>Object.assign(x, {t:x.t.replace(/ (?:a )?(Località|Tratta) non scritta$/, (_, q)=>", " + q.toLowerCase() + " non scritta")})).sort(ord);
  const att = [...R.att.values()].map(v=>({t:v.nome + (/^\S.* → |non scritta/.test(v.dove) ? ", " + v.dove.replace(/^(Località|Tratta) non/, x=>x.toLowerCase()) : anA(v.dove)), n:v.n, g:"attesa", peso:v.tot, v:mins(v.tot), s:"in " + anTur(v.n) + (v.min ? " · " + mins(v.min) + " oltre il programma" : " · nessun ritardo")})).sort(ord);
  return [["linee", "Ritardi per linea", rit(R.linee, soloTipo)], ["loc", "Ritardi per località", rit(R.loc, primo)], ["ore", "Ritardi per fascia oraria", rit(R.ore).map(x=>Object.assign(x, {t:"Ore " + x.t, g:"treno"}))], ["att", "Attese", att], ["tempi", "Tempi reali", tempi]]; }
const anTitolo = R => "dal " + dataNum(R.k0) + " al " + dataNum(R.k1), dataNum = k => k.slice(8, 10) + "/" + k.slice(5, 7) + "/" + k.slice(0, 4);
function anPeriodo(){ if (!anP) anP = {m:"anno"}; const o = oggi(), y = annoV || o.slice(0, 4); if (anP.m === "30" || anP.m === "90") { anP.da = kPiu(o, 1 - anP.m); anP.a = o; } else if (anP.m === "anno") { anP.da = y + "-01-01"; anP.a = y + "-12-31"; } return anP; }
function renderAnalisi(){ if (location.hash !== "#analisi") return; const P = anPeriodo(), C = $("anC"), el = (t, cl, tx) => { const e = document.createElement(t); if (cl) e.className = cl; if (tx != null) e.textContent = tx; return e; };
  const B = $("anPer"); B.textContent = ""; [["30", "30 giorni"], ["90", "90 giorni"], ["anno", "Anno " + (annoV || oggi().slice(0, 4))]].forEach(([m, t])=>{ const b = el("button", "sm" + (P.m === m ? " on" : ""), t); b.type = "button"; b.setAttribute("aria-pressed", P.m === m); b.addEventListener("click", ()=>{ anP = {m}; renderAnalisi(); }); B.append(b); });
  if (document.activeElement !== $("anDa")) $("anDa").value = P.da; if (document.activeElement !== $("anA")) $("anA").value = P.a;
  C.textContent = ""; $("anCop").hidden = true; anR = null; if (!P.da || !P.a || P.da > P.a) { C.append(el("p", "mRiep", "Scegli un periodo valido: la prima data deve venire prima della seconda.")); return; }
  const R = anDati(P.da, P.a), E = anElenchi(R), S1 = el("p", "mRiep"); anR = {R, E}; S1.append(el("b", "", R.turni), R.turni === 1 ? " turno concluso" : " turni conclusi"); C.append(S1);
  if (R.dubbi) C.append(el("p", "repW", (R.dubbi === 1 ? "1 turno lasciato fuori" : R.dubbi + " turni lasciati fuori") + ": orari da controllare."));
  if (R.senza) C.append(el("p", "repS", (R.senza === 1 ? "1 turno non ha" : R.senza + " turni non hanno") + " orari programmati: " + (R.senza === 1 ? "conta" : "contano") + " solo per attese e tempi reali."));
  if (!R.turni) { C.append(el("p", "hint", "Quando segni inizio e fine delle attività di un turno, qui vedi dove si perde tempo.")); return; }
  const K = el("div", "mpK anK"); [[mins(R.nato), "Ritardo nato"], [mins(R.natoAtt), "Di cui in attesa"], [mins(R.rec), "Recuperato"]].forEach(([v, t])=>{ const q = el("div"); q.append(el("b", "", v), el("small", "", t)); K.append(q); }); C.append(K);
  for (const [ch, tit, L] of E) { C.append(el("h3", "yH", tit)); if (!L.length) { C.append(el("p", "hint", ch === "tempi" ? "Nessuna attività con orari effettivi." : ch === "att" ? "Nessuna attesa." : "Nessun ritardo.")); continue; }
    const V = anTutte.has(ch) ? L : L.slice(0, AN_TOP); V.forEach(x=>{ const r = el("div", "mpR"), i = el("i"), q = el("div"), po = x.n < AN_MIN; i.style.background = `var(${GR[x.g][1]})`; q.append(el("b", "", x.t), el("small", "", x.s)); if (po) q.append(el("small", "anPo", "Pochi dati")); r.append(i, q, el("span", "mpKm" + (po ? " anPo" : x.brutto ? " anRit" : x.buono ? " anOk" : ""), x.v)); C.append(r); });
    if (L.length > AN_TOP) { const b = el("button", "sm anAlt", anTutte.has(ch) ? "Mostra meno" : "Mostra tutte (" + L.length + ")"); b.type = "button"; b.addEventListener("click", ()=>{ anTutte.has(ch) ? anTutte.delete(ch) : anTutte.add(ch); renderAnalisi(); }); C.append(b); } }
  $("anCop").hidden = !E.some(([, , L])=>L.some(x=>x.n >= AN_MIN)); }
function anTesto({R, E}){ // solo le righe con abbastanza casi; niente numeri di treno
  const G = E.map(([, t, L])=>[t, L.filter(x=>x.n >= AN_MIN)]).filter(x=>x[1].length);
  return ["ANALISI RITARDI E TEMPI REALI", "Periodo " + anTitolo(R), R.turni + (R.turni === 1 ? " turno concluso" : " turni conclusi") + " di un solo lavoratore", "Ritardo nato " + mins(R.nato) + ", di cui in attesa " + mins(R.natoAtt) + "; recuperato " + mins(R.rec)].join("\n") + "\n" +
    G.map(([t, L])=>"\n" + t.toUpperCase() + "\n" + L.map((x, i)=>(i + 1) + ". " + x.t + ": " + x.v + " (" + x.s + ")").join("\n") + "\n").join("") + "\nSono riportate solo le voci con almeno " + AN_MIN + " casi (per ritardi e attese, turni diversi). \"Di solito\" e \"reali\" sono valori mediani."; }
// (26/12, Cesare) strumenti di analisi: quelli nuovi si aggiungono in AV_VOCI, [pagina, titolo, sottotitolo, funzione se esce dalle Impostazioni]
let anVista = "anno", crDaProvare = null, tortaP = null; // vista da cui si è aperta l'analisi; accordo da provare appena l'editor è pronto; periodo dei grafici {m:"mese"|"anno", k:"AAAA-MM"}
const AV_VOCI = [["avGraf", "Attività", "Quanto tempo per ogni attività, in un mese o in un anno"],
  ["avRit", "Ritardi e tempi reali", "Dove nascono i ritardi e quanto durano davvero le attività", ()=>avEsci(()=>{ anP = {m:"anno"}; if (location.hash !== "#analisi") anVista = location.hash.slice(1) || "turno"; location.hash = "analisi"; window.scrollTo({top:0}); })],
  ["avPre", "Precisione delle previsioni", "Arrivo previsto alla partenza contro quello vero"],
  ["avAcc", "Prova degli accordi", "Cosa cambia sui tuoi turni con un accordo, mese per mese"],
  ["sim", "Simulazione", "Prova un turno con l'orologio e il GPS finti, senza toccare i tuoi dati"]];
function avEsci(fn){ salvaSet(); if (!$("dSet").open) fn(); } // come per Modifica mappa: prima si salvano le impostazioni; se c'è un errore restano aperte
function anTorna(){ location.replace(location.pathname + location.search + "#" + anVista); apriSet("avanz"); }
function setAvGraf(C){ const og = oggi(); if (!tortaP) tortaP = {m:"mese", k:(meseV || og).slice(0, 7)}; const P = tortaP, [y, m] = P.k.split("-").map(Number), mese = P.m === "mese";
  const el = (t, o) => Object.assign(document.createElement(t), o || {}), B = el("div", {className:"anPer"}); B.setAttribute("role", "group"); B.setAttribute("aria-label", "Periodo");
  for (const [k, t] of [["mese", "Mese"], ["anno", "Anno"]]) { const b = el("button", {type:"button", className:"sm" + (P.m === k ? " on" : ""), textContent:t}); b.setAttribute("aria-pressed", P.m === k); b.addEventListener("click", ()=>{ P.m = k; disegnaSet(); }); B.append(b); }
  const N = el("div", {className:"mNav"}), va = (d, et, ic) => { const b = el("button", {type:"button", className:"sm", id:d < 0 ? "avPrima" : "avDopo"}); b.setAttribute("aria-label", et); b.append(icona(ic)); b.addEventListener("click", ()=>{ P.k = kDi(new Date(y, m - 1 + d*(mese ? 1 : 12), 1)).slice(0, 7); disegnaSet(); $(b.id).focus(); }); return b; };
  N.append(va(-1, mese ? "Mese precedente" : "Anno precedente", "sx"), el("h2", {textContent:mese ? MESI[m-1] + " " + y : String(y)}), va(1, mese ? "Mese successivo" : "Anno successivo", "dx"));
  const G = []; for (let k = mese ? P.k + "-01" : y + "-01-01"; k.startsWith(mese ? P.k : String(y)); k = kPiu(k, 1)) G.push(k);
  const T = el("div", {className:"torta"}); tortaTocchi(T); torta(T, G, mese ? "in " + MESI[m-1] + " " + y : "nel " + y); C.append(B, N, T, el("p", {className:"hint", textContent:"Contano solo i turni conclusi."})); }
function setAvAcc(C){ const d = fdLeggi("turno.accordi"), L = (d && Array.isArray(d.accordi) ? d.accordi : []).filter(a=>a && !a.eliminato).sort((p, q)=>String(q.aggiornato).localeCompare(String(p.aggiornato))), n = document.createElement("p"); n.className = "iNota"; n.textContent = L.length ? "Scegli l'accordo da provare sui tuoi turni." : "Nessun accordo da provare: prima ne serve uno."; C.append(n);
  setMenu(C, L.map(a=>{ const r = (a.regole || []).length; return [a.id, a.nome, r + (r === 1 ? " regola" : " regole"), ()=>avEsci(()=>{ crDaProvare = a.id; if (location.hash === "#crea") renderTutto(); else location.hash = "crea"; })]; })); }
["anDa", "anA"].forEach(id=>$(id).addEventListener("change", ()=>{ anP = {m:"date", da:$("anDa").value, a:$("anA").value}; renderAnalisi(); }));
$("anCop").addEventListener("click", async ()=>{ if (!anR) return; const b = $("anCop"), ok = await copiaTesto(anTesto(anR), $("vN")); b.textContent = ok ? "Copiato" : "Copia non riuscita"; setTimeout(()=>{ b.textContent = "Copia"; }, 2500); });


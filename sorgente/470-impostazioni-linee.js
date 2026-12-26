var bozzaMap = null;
const MP_RAGGI = [[50, "50 km di binario"], [100, "100 km di binario"], [150, "150 km di binario"], [200, "200 km di binario"], [300, "300 km di binario"], [500, "500 km di binario"], [0, "Tutta Italia e Svizzera"]];
function mpNomeEsatto(v){ v = String(v||"").trim(); if (!v || !MP.tutte) return null; const k = mpNorm(v); const s = MP.tutte.find(x=>x.nome === v) || MP.tutte.find(x=>x.k === k || x.ka.includes(k)); return s ? s.nome : null; }
function mpSuggTutte(inp, dl){ const c = mpCandidati(inp.value, 20, MP.tutte); dl.textContent = ""; for (const s of c) { const o = document.createElement("option"); o.value = s.nome; o.label = MP_TIPO[s.t]; dl.append(o); } }
// (20/12, Cesare) suggerimenti delle stazioni SOTTO il campo: l'elenco del telefono (datalist) si apriva sopra e copriva il campo
// (23/12, Cesare) miei = estremi di linee, manovre, camminamenti e spostamenti: i tuoi punti si vedono appena tocchi il campo e non finiscono più dietro alle stazioni con un nome simile
function mpMieiPunti(q){ const o = mpImp(), L = (o.poi || []).map(p=>{ const loc = mpPoiLoc(p); return {nome:p.nome, t:p.t, k:mpNorm(p.nome), ka:[], poi:true, loc, kl:loc ? [loc, mpSigla(loc, o)].map(mpNorm) : []}; });
  if (q.length < 2) return {nome:L.sort((a, b)=>a.nome.localeCompare(b.nome, "it", {numeric:true})), loc:[]};
  const nome = mpCandidati(q, L.length, L); return {nome, loc:mpCandidati(q, L.length, L.filter(s=>!nome.includes(s) && s.kl.length).map(s=>({...s, k:s.kl[0], ka:s.kl.slice(1)})))}; }
function mpSuggSotto(inp, cont, scelta, miei){ const L = document.createElement("div"); L.className = "mpQL mpSg"; L.hidden = true; cont.append(L);
  const agg = tutti => { L.textContent = ""; L.scrollTop = 0; const q = tutti === true ? "" : inp.value.trim(), m = miei && MP.tutte ? mpMieiPunti(q) : {nome:[], loc:[]}, gia = new Set([...m.nome, ...m.loc].map(s=>s.nome));
    const c = [...m.nome, ...(q.length >= 2 && MP.tutte ? mpCandidati(q, 6, MP.tutte).filter(s=>!(s.poi && gia.has(s.nome))) : []), ...m.loc]; L.hidden = !c.length;
    for (const s of c) { const b = document.createElement("button"); b.type = "button"; const sm = document.createElement("small"); sm.textContent = MP_TIPO[s.t] + (s.loc ? " · " + s.loc : ""); b.append(s.nome, sm);
      b.addEventListener("pointerdown", e=>e.preventDefault()); // il campo resta attivo: niente salto della tastiera prima del tocco
      b.addEventListener("click", ()=>{ inp.value = s.nome; L.hidden = true; if (scelta) scelta(s.nome); }); L.append(b); } };
  inp.addEventListener("input", agg);
  if (miei) inp.addEventListener("focus", ()=>{ const v = inp.value.trim(); if (v && mpNomeEsatto(v)) { inp.select(); agg(true); } else agg(); }); // nome già scritto: si seleziona, così scrivi subito quello nuovo
  inp.addEventListener("focus", ()=>setTimeout(()=>inp.scrollIntoView({block:"start", behavior:"smooth"}), 300)); // il campo sale sopra la tastiera, i suggerimenti sotto restano visibili
  inp.addEventListener("blur", ()=>setTimeout(()=>{ L.hidden = true; }, 250)); }
function mpSetPagMappa(C){ // (25/12, Cesare) Impostazioni › Mappa: quanti km di binario si vedono e la modifica della mappa
  const B = bozzaMap || (bozzaMap = mpImp()), base = B._base != null ? String(B._base).trim() : B.base;
  const box = document.createElement("div"); box.className = "sI"; const r = document.createElement("div"); r.className = "r tx";
  const se = document.createElement("select"); se.id = "sMp_r"; for (const [v, t] of MP_RAGGI) { const o = document.createElement("option"); o.value = v; o.textContent = t; se.append(o); }
  se.value = String(MP_RAGGI.some(r=>r[0] === +B.raggio) ? +B.raggio : 150); se.disabled = !base; se.addEventListener("change", ()=>{ B.raggio = +se.value; });
  const l = document.createElement("label"); l.htmlFor = se.id; l.textContent = "Km di binario visibili"; const sm = document.createElement("small");
  sm.textContent = base ? "Contati lungo i binari da " + base + ", non in linea d'aria. Le località più lontane non si vedono e non si trovano" : "Senza base operativa si vede tutta la rete di Italia e Svizzera: la base si sceglie in Località"; l.append(sm); r.append(l, se); box.append(r); C.append(box);
  const h = document.createElement("h3"); h.className = "yH"; h.textContent = "Punti e binari"; const n = document.createElement("p"); n.className = "iNota"; n.textContent = "Apre la mappa per aggiungere, spostare o togliere punti e binari. Le impostazioni cambiate si salvano.";
  const az = document.createElement("div"); az.className = "btns"; const b = document.createElement("button"); b.type = "button"; b.className = "sm"; b.textContent = "Modifica mappa"; b.addEventListener("click", mpEdDaSet); az.append(b); C.append(h, n, az); }
function setMappa(C){
  const B = bozzaMap || (bozzaMap = mpImp());
  if (!MP.tutte) { const w = document.createElement("p"); w.className = "hint"; w.textContent = "Carico l'elenco delle stazioni…"; C.append(w); mpIndice().then(()=>{ if (setPag === "mappa" || setPag === "loc") disegnaSet(); }).catch(()=>{ w.textContent = "Elenco delle stazioni non trovato."; }); return; }
  if (setPag === "mappa") { mpSetLinee(C, B); return; } // (20/12, Cesare) Località e Linee in due pagine
  const box = document.createElement("div"); box.className = "sI";
  const riga = (et, nota, el) => { const r = document.createElement("div"); r.className = "r tx"; const l = document.createElement("label"); l.htmlFor = el.id; l.textContent = et; const sm = document.createElement("small"); sm.textContent = nota; l.append(sm); r.append(l, el); box.append(r); return r; };
  const dl = document.createElement("datalist"); dl.id = "sMpL"; C.append(dl);
  const bi = document.createElement("input"); bi.id = "sMp_base"; bi.autocomplete = "off"; bi.placeholder = "Nessuna: tutta la rete"; bi.value = B._base != null ? B._base : B.base;
  bi.addEventListener("input", ()=>{ B._base = bi.value; });
  mpSuggSotto(bi, riga("Base operativa", "Stazione o scalo dove inizi i turni: sulla mappa ha il simbolo della sede", bi), v=>{ B._base = v; if (!B.pref.includes(v)) B.pref.unshift(v); disegnaSet(); }); // (20/12, Cesare) la base entra da sola tra le preferite
  C.append(box);
  const h = document.createElement("h3"); h.className = "yH"; h.textContent = "Località preferite"; C.append(h);
  const np = document.createElement("p"); np.className = "iNota"; np.textContent = "Compaiono per prime nei suggerimenti di Da/A e nelle ricerche, e sulla mappa hanno un pallino blu. Puoi aggiungerle anche toccando una stazione sulla mappa. Accanto al nome c'è la sigla (es. DO2): va davanti ai nomi dei punti che aggiungi vicino, come DO2-DepLoc."; C.append(np);
  const pb = document.createElement("div"); pb.className = "sI mpPref";
  const baseN = B._base != null ? (mpNomeEsatto(B._base) || "") : B.base; if (baseN && !B.pref.includes(baseN)) B.pref.unshift(baseN);
  B.pref.forEach((nome, i)=>{ const r = document.createElement("div"); r.className = "mpPrefR"; const t = document.createElement("span"); t.textContent = nome;
    if (nome === baseN) { const sb = document.createElement("small"); sb.className = "mpBaseE"; sb.textContent = "Base"; r.append(t, mpSiglaCampo(B, nome), sb); pb.append(r); return; }
    const x = document.createElement("button"); x.type = "button"; x.className = "sm"; x.setAttribute("aria-label", "Togli " + nome); x.innerHTML = '<i class="fi x" aria-hidden="true"></i>';
    x.addEventListener("click", ()=>{ B.pref.splice(i, 1); disegnaSet(); }); r.append(t, mpSiglaCampo(B, nome), x); pb.append(r); });
  if (!B.pref.length) { const v = document.createElement("p"); v.className = "hint"; v.textContent = "Nessuna località preferita."; pb.append(v); }
  const ar = document.createElement("div"); ar.className = "mpPrefA"; const ai = document.createElement("input"); ai.id = "sMp_add"; ai.autocomplete = "off"; ai.placeholder = "Aggiungi una stazione"; ai.setAttribute("aria-label", "Aggiungi una località preferita");
  const ab = document.createElement("button"); ab.type = "button"; ab.className = "sm"; ab.textContent = "Aggiungi";
  ab.addEventListener("click", ()=>{ const nm = mpNomeEsatto(ai.value); if (!nm) { setErr = "“" + ai.value.trim() + "” non è una stazione della mappa: scegli un nome dai suggerimenti."; disegnaSet(); return; } if (!B.pref.includes(nm)) B.pref.push(nm); setErr = ""; disegnaSet(); });
  ar.append(ai, ab); pb.append(ar); mpSuggSotto(ai, pb, nm=>{ if (!B.pref.includes(nm)) B.pref.push(nm); setErr = ""; disegnaSet(); }); C.append(pb);
}
function mpSalvaImp(){ // dal Salva delle impostazioni: testo d'errore oppure ""
  const B = bozzaMap; if (!B) return ""; bozzaMap = null;
  if (B._base != null) { const v = String(B._base).trim(); if (v) { const nm = mpNomeEsatto(v); if (!nm) { bozzaMap = B; return "“" + v + "” non è una stazione della mappa: scegli la base dai suggerimenti."; } B.base = nm; } else B.base = ""; delete B._base; }
  if (B.base && !B.pref.includes(B.base)) B.pref.unshift(B.base);
  { const e = mpLineeOk(B); if (e) { bozzaMap = B; return e; } }
  for (const k of ["manovre", "camminamenti", "spostamenti"]) for (const l of B[k] || []) { if (!l.id) l.id = fdId(k[0]); for (const [n, r] of [["da", "daRif"], ["a", "aRif"]]) { const g = mpRifDi(l[n]); if (g) l[r] = g; } }
  B.loco = [...new Set([...(B.loco || []).map(x=>String(x).trim()).filter(Boolean), ...(B.linee || []).flatMap(l=>[...(l.prest || []), ...(l.prestR || [])].flatMap(p=>p.loco || []))].filter(x=>String(x).toUpperCase() !== "TUTTE"))]; // le locomotive scritte nelle linee entrano nell'elenco
  const prima = mpImp(); mpSalvaImpL(B); MP.pref = new Set(B.pref);
  if (prima.base !== B.base || (+prima.raggio||0) !== (+B.raggio||0)) mpRicarica();
  return ""; }

// (20/12, Cesare) LINEE PREFERITE: solo tra due località preferite; per ogni linea, per ora, la prestazione massima (tonnellate) per tipo di locomotiva.
// Più locomotive con la stessa prestazione nello stesso campo, separate da virgola. Il percorso si può disegnare (passaggi in l.via): nome "A - C (via B)".
// La linea ha un senso (da → a): in salita la prestazione cambia; "Aggiungi il senso opposto" la copia al contrario. Salvate in turno.mappa.imp.linee.
const mpLocoL = v => (Array.isArray(v) ? v : String(v || "").split(",")).map(x=>String(x).trim()).filter(Boolean);
const mpNomeLinea = l => l.da + " - " + l.a + ((l.via || []).length ? " (via " + ((l.vn && l.via.includes(l.vn)) ? l.vn : l.via[0]) + ")" : ""); // (20/12, Cesare) tra parentesi il primo passaggio toccato (l.vn)
const mpChiaveLinea = l => [l.da, ...(l.via || []), l.a].join(">");
function mpPuntiLinea(l){ if (!MP.rete) return null; const S = MP.rete.S, tr = n => S.find(s=>s.nome === n), P = [l.da, ...(l.via || []), l.a].map(tr); return P.some(s=>!s) ? null : mpTrattaPunti(P); }
function mpKmLinea(l){ const p = mpPuntiLinea(l); return p ? p.km : null; }
const mpLinAperte = new Set(); // (20/12, Cesare) linee aperte nelle impostazioni: le altre restano chiuse, così si trova subito quella da cambiare
// (23/12, Cesare) ESTREMI di una linea già salvata. Colore, nazione e prestazioni restano. Tempi medi e ultima percorrenza valgono per la linea intera: restano se
// i due estremi si spostano di meno di 500 m (la stessa tolleranza della linea percorsa per intero), altrimenti si tolgono e si ricalcolano dai turni.
// Restano i passaggi che non fanno tornare indietro e il tratto della prestazione se è ancora sul percorso. Si riparte sempre da com'era la linea prima della modifica.
const mpLinPrima = new WeakMap();
function mpLineaEstremo(l, nn, nome, B){ // testo d'errore oppure ""
  if (l[nn] === nome) return ""; if (l[nn === "da" ? "a" : "da"] === nome) return "Da e A devono essere due punti diversi.";
  if (!mpLinPrima.has(l)) mpLinPrima.set(l, clona({da:l.da, a:l.a, daRif:l.daRif, aRif:l.aRif, via:l.via, vn:l.vn, tr:l.tr, tempi:l.tempi, tempiR:l.tempiR, ult:l.ult}));
  const O = mpLinPrima.get(l), n = {da:l.da, a:l.a, daRif:l.daRif, aRif:l.aRif, [nn]:nome, [nn + "Rif"]:nome === O[nn] ? O[nn + "Rif"] : mpRifDi(nome, B)};
  const pt = (nm, rif) => mpRisolvi(nm, rif) || (rif && rif.lat != null ? {x:mpX(rif.lon), y:mpY(rif.lat)} : null), qui = (p, q) => !!p && !!q && Math.hypot(p.x - q.x, p.y - q.y)*Math.cos(mpLat(p.y)*Math.PI/180) <= 500;
  const sa = pt(n.da, n.daRif), sb = pt(n.a, n.aRif), stessa = (n.da === O.da || qui(pt(O.da, O.daRif), sa)) && (n.a === O.a || qui(pt(O.a, O.aRif), sb));
  let P = [{nome:n.da, s:mpRisolvi(n.da, n.daRif)}, ...(O.via || []).filter(v=>v !== n.da && v !== n.a).map(v=>({nome:v, s:mpRisolvi(v)})), {nome:n.a, s:mpRisolvi(n.a, n.aRif)}];
  if (P.every(p=>p.s)) { const indietro = i => { const a = mpTrattaPunti([P[i-1].s, P[i].s]), b = mpTrattaPunti([P[i].s, P[i+1].s]); if (!a || !b) return false; const ca = mpCelle(a.pts, new Set()), cb = mpCelle(b.pts, new Set()); let c = 0; for (const x of ca) if (cb.has(x)) c++; return c > .5*Math.min(ca.size, cb.size); };
    while (P.length > 2 && indietro(1)) P.splice(1, 1); while (P.length > 2 && indietro(P.length - 2)) P.splice(P.length - 2, 1); }
  n.via = P.slice(1, -1).map(p=>p.nome); const k = mpChiaveGruppo(n), dop = (B.linee || []).find(o=>o !== l && !o.unita && mpChiaveGruppo(o) === k); if (dop) return "La linea " + mpNomeLinea(dop) + " c'è già.";
  const metti = (c, v) => { if (v == null || Array.isArray(v) && !v.length) delete l[c]; else l[c] = clona(v); };
  for (const c of ["da", "a", "daRif", "aRif", "via"]) metti(c, n[c]); metti("vn", O.vn && n.via.includes(O.vn) ? O.vn : null);
  for (const c of ["tempi", "tempiR", "ult"]) metti(c, stessa ? O[c] : null);
  let tr = O.tr; if (tr && !stessa) { const p = P.every(p=>p.s) ? mpTrattaPunti(P.map(p=>p.s)) : null; for (const s of [mpRisolvi(tr.da, tr.daRif), mpRisolvi(tr.a, tr.aRif)]) if (!p || !s || mpVicinoPts(p.pts, s.x, s.y).d > 500) tr = null; } metti("tr", tr);
  l._nuova = !stessa; return ""; }
function mpLinEstremi(box, l, B){ const lr = document.createElement("div"); lr.className = "mpKLoc mpEst"; box.append(lr);
  for (const [nn, et] of [["da", "Da"], ["a", "A"]]) { const w = document.createElement("div"), lb = document.createElement("small"), i = document.createElement("input"), c = "_e" + nn; lb.textContent = et; i.autocomplete = "off"; i.value = l[c] != null ? l[c] : l[nn]; i.disabled = !MP.rete; i.setAttribute("aria-label", et + ": estremo della linea");
    const usa = nm => { delete l[c]; if (nm === l[nn]) return; const k = mpChiaveLinea(l); setErr = mpLineaEstremo(l, nn, nm, B); if (!setErr) { mpLinAperte.delete(k); mpLinAperte.add(mpChiaveLinea(l)); } disegnaSet(); };
    i.addEventListener("input", ()=>{ l[c] = i.value; }); i.addEventListener("change", ()=>{ const nm = mpNomeEsatto(i.value); if (nm) usa(nm); }); w.append(lb, i); lr.append(w); mpSuggSotto(i, box, usa, true); }
  const p = document.createElement("p"); p.className = "hint mpEstH"; p.textContent = !MP.rete ? "Carico la mappa per cambiare gli estremi…" : l._nuova ? "Estremi cambiati: tempi e ultima percorrenza ripartono e si ricalcolano dai tuoi turni. Controlla il percorso con " + ((l.via || []).length ? "Ridisegna" : "Disegna") + " il percorso." : ""; p.hidden = !p.textContent; box.append(p);
  if (!MP.rete) mpCarica().then(()=>{ lr.querySelectorAll("input").forEach(i=>{ i.disabled = false; }); p.hidden = true; }).catch(()=>{ p.textContent = "Mappa non trovata: gli estremi non si possono cambiare adesso."; }); }
// (26/12, Cesare) ordine delle linee preferite nelle Impostazioni: cambia solo come si vedono, mai i dati. Un criterio nuovo = una riga in più: {id, nome, chiave(l) = gruppo (facoltativa), titoli, per(l) = testo da ordinare}
const MP_ORD = [{id:"mano", nome:"Inserimento"}, {id:"nome", nome:"Alfabetico", per:l=>mpNomeLinea(l)}, {id:"naz", nome:"Nazione", chiave:l=>["it", "ch"].indexOf(l.naz) < 0 ? 2 : ["it", "ch"].indexOf(l.naz), titoli:["Italia", "Svizzera", "Nazione non scelta"], per:l=>mpNomeLinea(l)}];
const mpOrd = () => { let v = null; try { v = localStorage.getItem("turno.lineeOrdine"); } catch(e) {} return MP_ORD.find(o=>o.id === v) || MP_ORD[0]; };
function mpOrdina(L){ const o = mpOrd(), V = L.map((l, li)=>({l, li})).filter(v=>v.l && !v.l.unita); if (!o.per) return V; for (const v of V) { v.g = o.chiave ? o.chiave(v.l) : 0; v.n = String(o.per(v.l)); } V.sort((p, q)=>p.g - q.g || p.n.localeCompare(q.n, "it", {sensitivity:"base", numeric:true}) || p.li - q.li); if (o.titoli) V.forEach((v, i)=>{ if (!i || V[i-1].g !== v.g) v.titolo = o.titoli[v.g]; }); return V; }
function mpOrdScelta(C){ const d = document.createElement("div"), e = document.createElement("span"); d.className = "mpLinCol mpOrd"; d.setAttribute("role", "group"); d.setAttribute("aria-label", "Ordina le linee"); e.className = "u"; e.textContent = "Ordina per"; d.append(e); for (const o of MP_ORD) { const b = document.createElement("button"), on = o === mpOrd(); b.type = "button"; b.className = "sm mpNaz" + (on ? " on" : ""); b.setAttribute("aria-pressed", String(on)); b.textContent = o.nome; b.addEventListener("click", ()=>{ try { localStorage.setItem("turno.lineeOrdine", o.id); } catch(e) {} disegnaSet(); }); d.append(b); } C.append(d); }
function mpSetLinee(C, B){
  if (!Array.isArray(B.linee)) B.linee = [];
  const h = document.createElement("h3"); h.className = "yH"; h.textContent = "Linee preferite"; C.append(h);
  const n = document.createElement("p"); n.className = "iNota"; n.textContent = "Una linea va da una stazione o da un punto della mappa a un altro e vale nei due sensi: cambiano solo le prestazioni (nelle linee svizzere peso norma). Più locomotive con la stessa prestazione vanno nello stesso campo, separate da virgola; se non scrivi niente vale Tutte 2500 t. Se tra le due località ci sono più strade, disegna il percorso: lì puoi anche segnare il tratto a cui vale la prestazione. I tempi di percorrenza si registrano da soli quando un treno concluso percorre la linea intera; dal quinto viaggio quelli lontani più del 25% dalla media restano salvati ma non contano. I tipi di locomotiva si aggiungono in Impostazioni › Locomotive."; C.append(n);
  const dl = document.createElement("div"); dl.hidden = true; const usate = new Set(); B.linee.forEach(l=>(l.prest || []).forEach(p=>mpLocoL(p.loco).forEach(x=>usate.add(x))));
  [...usate].sort().forEach(v=>{ const o = document.createElement("option"); o.value = v; dl.append(o); }); C.append(dl);
  if (B.linee.filter(l=>l && !l.unita).length > 1) mpOrdScelta(C);
  mpOrdina(B.linee).forEach(({l, li, titolo})=>{ if (titolo) { const h4 = document.createElement("div"); h4.className = "mpSelH mpOrdH"; h4.textContent = titolo; C.append(h4); } const box = document.createElement("div"); box.className = "sI mpLin";
    const t = document.createElement("div"); t.className = "mpLinT"; const b = document.createElement("b"); b.textContent = mpNomeLinea(l); const km = mpKmLinea(l);
    const ap = mpLinAperte.has(mpChiaveLinea(l)), np = (l.prest || []).length + (l.prestR || []).length, tt = [...(l.prest || []), ...(l.prestR || [])].map(p=>+(p._t != null ? String(p._t).replace(",", ".") : p.t) || 0), mx = tt.length ? Math.max(...tt) : 0;
    const sm = document.createElement("small"); sm.textContent = (km != null ? mpKm(km) + " · " : "") + (ap ? "da " + l.da + " verso " + l.a : np ? np + (np === 1 ? " prestazione" : " prestazioni") + (mx ? " · fino a " + mx + " t" : "") : "Tutte 2500 t");
    const dot = document.createElement("i"); dot.className = "mpDot"; dot.style.background = l.col || MP_LCOL[0]; b.prepend(dot); if (l.naz) { const fl = document.createElement("i"); fl.className = "mpBand " + l.naz; fl.setAttribute("aria-label", l.naz === "ch" ? "Svizzera" : "Italia"); b.insertBefore(fl, dot.nextSibling); }
    const tx = document.createElement("div"); tx.className = "mpLinA"; tx.setAttribute("role", "button"); tx.tabIndex = 0; tx.setAttribute("aria-expanded", String(ap)); tx.append(b, sm);
    const apri = () => { const k = mpChiaveLinea(l); if (mpLinAperte.has(k)) mpLinAperte.delete(k); else mpLinAperte.add(k); disegnaSet(); };
    tx.addEventListener("click", apri); tx.addEventListener("keydown", e=>{ if (e.key === "Enter" || e.key === " ") { e.preventDefault(); apri(); } });
    const cv = document.createElement("button"); cv.type = "button"; cv.className = "sm"; cv.setAttribute("aria-label", ap ? "Chiudi la linea" : "Apri la linea"); cv.innerHTML = '<i class="fi ' + (ap ? "su" : "giu") + '" aria-hidden="true"></i>'; cv.addEventListener("click", apri);
    const x = document.createElement("button"); x.type = "button"; x.className = "sm"; x.setAttribute("aria-label", "Togli la linea " + mpNomeLinea(l)); x.innerHTML = '<i class="fi x" aria-hidden="true"></i>';
    x.addEventListener("click", ()=>{ if (!doppio(x, "Tocca ancora")) return; B.linee = B.linee.filter(o=>o !== l && !(l.id && o.unita === l.id)); disegnaSet(); }); t.append(tx, cv, x); box.append(t); { const q = pvDiLinea(l); if (q) { const r = mtDiv("pvLn", box), s = document.createElement("span"); r.append(pvSimb(q.o, mpNomeLinea(l), q.righe)); s.textContent = {S:"Tempi simulati", R:"Tempi reali", "S+R":"Tempi reali sul " + Math.max(1, Math.min(99, Math.round(100*q.o.r/(q.o.r + q.o.s + q.o.p)))) + "% dei km"}[pvSigla(q.o)]; r.append(s); } } mpDaSistemare(box, l, B);
    if (dlPronto) lvTasto({id:"imp|" + (l.id || li), da:l.da, a:l.a, quanti:()=>mpKmLinea(l)}, ()=>{ const p = mpPuntiLinea(l); return p && p.pts; }, b=>t.after(b)); if (!ap) { box.classList.add("chiusa"); C.append(box); return; }
    mpLinEstremi(box, l, B); const pn = mpPrestNome(l);
    for (const rov of [false, true]) { const campo = rov ? "prestR" : "prest", hs = document.createElement("div"); hs.className = "mpSelH"; hs.textContent = pn + " da " + (rov ? l.a : l.da) + " verso " + (rov ? l.da : l.a); box.append(hs);
    if (!(l[campo] || []).length) { const v = document.createElement("p"); v.className = "hint"; v.textContent = "Non scritta: vale Tutte 2500 t."; box.append(v); }
    (l[campo] || []).forEach((p, pi)=>{ const r = document.createElement("div"); r.className = "mpLinR";
      const lo = document.createElement("input"); lo.autocomplete = "off"; lo.placeholder = "Locomotive (es. E.483, E.494)"; lo.setAttribute("aria-label", "Tipi di locomotiva, separati da virgola"); lo.value = p._loco != null ? p._loco : mpLocoL(p.loco).join(", "); lo.addEventListener("input", ()=>{ p._loco = lo.value; });
      const to = document.createElement("input"); to.inputMode = "numeric"; to.placeholder = "t"; to.setAttribute("aria-label", pn + " massima in tonnellate"); to.value = p._t != null ? p._t : (p.t || ""); to.addEventListener("input", ()=>{ p._t = to.value; });
      const u = document.createElement("span"); u.className = "u"; u.textContent = "t";
      const xx = document.createElement("button"); xx.type = "button"; xx.className = "sm"; xx.setAttribute("aria-label", "Togli questa riga"); xx.innerHTML = '<i class="fi x" aria-hidden="true"></i>'; xx.addEventListener("click", ()=>{ l[campo].splice(pi, 1); disegnaSet(); });
      r.append(lo, to, u, xx); mpSuggLoco(lo, r, B, p); box.append(r); });
    const ab = document.createElement("div"); ab.className = "mpLinB"; const ag = document.createElement("button"); ag.type = "button"; ag.className = "sm"; ag.textContent = "Aggiungi " + pn.toLowerCase();
    ag.addEventListener("click", ()=>{ (l[campo] || (l[campo] = [])).push({loco:["Tutte"], t:2500}); disegnaSet(); }); ab.append(ag); box.append(ab);
    const TT = (rov ? l.tempiR : l.tempi) || [], tp = document.createElement("p"); tp.className = "hint"; const tm = mpTempiMedia(l, rov);
    tp.textContent = TT.length ? "Ultimi tempi: " + TT.map(e=>e.d.slice(8, 10) + "/" + e.d.slice(5, 7) + " " + e.min + " min" + (e.fuori ? " (fuori media)" : "")).join(" · ") + (tm != null ? " · media " + Math.round(tm) + " min" : " · la media conta da 5 viaggi") : "Tempi di percorrenza: ancora nessun viaggio sulla linea intera" + (tm != null ? ". Media della base: " + Math.round(tm) + " min." : ".");
    box.append(tp); }
    pvCancellaTasto(box, l);
    { const trp = document.createElement("p"); trp.className = "hint"; trp.textContent = pn + ": " + (l.tr ? "tratto " + l.tr.da + " – " + l.tr.a : "tutta la linea") + ". Il tratto si segna in Disegna il percorso."; box.append(trp); }
    pvPesoLinea(box, l);
    const cr = document.createElement("div"); cr.className = "mpLinCol"; const ce = document.createElement("span"); ce.className = "u"; ce.textContent = "Colore"; cr.append(ce);
    MP_LCOL.forEach(c=>{ const on = c === (l.col || MP_LCOL[0]), bc = document.createElement("button"); bc.type = "button"; bc.className = "mpCol" + (on ? " on" : ""); bc.style.background = c; bc.setAttribute("aria-label", "Colore della linea"); bc.setAttribute("aria-pressed", String(on));
      bc.addEventListener("click", ()=>{ const k = mpChiaveGruppo(l); B.linee.forEach(o=>{ if (mpChiaveGruppo(o) === k) o.col = c; }); disegnaSet(); }); cr.append(bc); });
    const az = document.createElement("div"); az.className = "mpLinB";
    const dz = document.createElement("button"); dz.type = "button"; dz.className = "sm"; dz.textContent = (l.via || []).length ? "Ridisegna il percorso" : "Disegna il percorso"; dz.addEventListener("click", ()=>mpLineaDisegna(li)); az.append(dz);
    const naz = document.createElement("div"); naz.className = "mpLinCol"; const ne = document.createElement("span"); ne.className = "u"; ne.textContent = "Nazione"; naz.append(ne);
    for (const [c, tt2] of [["it", "Italia"], ["ch", "Svizzera"]]) { const bn = document.createElement("button"); bn.type = "button"; bn.className = "sm mpNaz" + (l.naz === c ? " on" : ""); bn.setAttribute("aria-pressed", String(l.naz === c));
      const fl = document.createElement("i"); fl.className = "mpBand " + c; fl.setAttribute("aria-hidden", "true"); bn.append(fl, tt2);
      bn.addEventListener("click", ()=>{ const k = mpChiaveGruppo(l); B.linee.forEach(o=>{ if (mpChiaveGruppo(o) === k) o.naz = c; }); disegnaSet(); }); naz.append(bn); }
    const ur = document.createElement("div"); ur.className = "mpLinCol"; const ue = document.createElement("span"); ue.className = "u"; ue.textContent = "Ultima percorrenza";
    const ui = document.createElement("input"); ui.type = "date"; ui.className = "mpUlt"; ui.max = oggi(); ui.value = l.ult || ""; ui.setAttribute("aria-label", "Ultima percorrenza della linea");
    ui.addEventListener("change", ()=>{ const k = mpChiaveGruppo(l), v = /^\d{4}-\d{2}-\d{2}$/.test(ui.value) ? ui.value : ""; B.linee.forEach(o=>{ if (mpChiaveGruppo(o) === k) { if (v) o.ult = v; else delete o.ult; } }); });
    ur.append(ue, ui); box.append(az, ur, naz, cr); C.append(box); });
  // (20/12, Cesare) nuova linea: da e a sono qualsiasi stazione o punto della mappa
  const nb = document.createElement("div"); nb.className = "sI mpLinN"; const hn = document.createElement("h3"); hn.textContent = "Nuova linea"; nb.append(hn);
  const fd = document.createElement("div"); fd.className = "mpKA"; const sa = document.createElement("input"), sb = document.createElement("input"); sa.id = "sMp_lda"; sb.id = "sMp_la"; sa.autocomplete = sb.autocomplete = "off"; sa.placeholder = "Da"; sb.placeholder = "A"; sa.setAttribute("aria-label", "Da"); sb.setAttribute("aria-label", "A");
  fd.append(sa, sb); nb.append(fd); mpSuggSotto(sa, nb, null, true); mpSuggSotto(sb, nb, null, true);
  const bt = document.createElement("button"); bt.type = "button"; bt.className = "sm"; bt.textContent = "Aggiungi linea";
  bt.addEventListener("click", ()=>{ const da = mpNomeEsatto(sa.value), a = mpNomeEsatto(sb.value);
    if (!da || !a) { setErr = "“" + (!da ? sa.value : sb.value).trim() + "” non è una stazione né un punto della mappa: scegli un nome dai suggerimenti."; disegnaSet(); return; }
    if (da === a) { setErr = "Da e A devono essere due punti diversi."; disegnaSet(); return; }
    if (B.linee.some(l=>!l.unita && !(l.via || []).length && ((l.da === da && l.a === a) || (l.da === a && l.a === da)))) { setErr = "La linea " + da + " - " + a + " c'è già: per un'altra strada disegna il percorso."; disegnaSet(); return; }
    setErr = ""; const l = {id:fdId("l"), da, a, prest:[]}; for (const [nn, r] of [["da", "daRif"], ["a", "aRif"]]) { const g = mpRifDi(l[nn], B); if (g) l[r] = g; } B.linee.push(l); mpLinAperte.add(mpChiaveLinea({da, a})); disegnaSet(); });
  const az = document.createElement("div"); az.className = "btns"; az.append(bt); nb.append(az); C.append(nb); }

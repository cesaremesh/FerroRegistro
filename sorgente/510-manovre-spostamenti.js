function mpPercK(kind, l){ const P = [l.da, ...(l.via || []), l.a].map((n, i, A)=>mpRisolvi(n, i === 0 ? l.daRif : i === A.length - 1 ? l.aRif : null)); if (P.length < 2 || P.some(s=>!s)) return null;
  const retta = () => { let km = 0; const pts = []; P.forEach((s, i)=>{ pts.push(s.x, s.y); if (i) km += Math.hypot(s.x - P[i-1].x, s.y - P[i-1].y) * Math.cos(mpLat((s.y + P[i-1].y)/2)*Math.PI/180) / 1000; }); return {km, pts, aria:true}; };
  if (kind === "camminamenti" || kind === "spostamenti" || l.aria) return retta(); const p = mpTrattaPunti(P); return p ? {km:p.km, pts:p.pts, aria:false} : retta(); } // le manovre senza binari vanno in linea d'aria
function mpKMappa(kind){ if (!MP.rete) return []; const L = mpImp()[kind] || [], ch = JSON.stringify(L) + "|" + MP.rete.S.length; MP.kP = MP.kP || {}; if (MP.kP[kind] && MP.kP[kind].ch === ch) return MP.kP[kind].v;
  const v = []; L.forEach((l, i)=>{ const p = mpPercK(kind, l); if (p) v.push({k:kind + ":" + (l.id || i), kind, i, l, pts:p.pts, km:p.km, aria:p.aria}); }); MP.kP[kind] = {ch, v}; return v; }
function mpKVicina(wx, wy, tol){ let best = null, bd = tol;
  for (const [kind, on] of [["manovre", mpVis.man], ["camminamenti", mpVis.cam], ["spostamenti", mpVis.spo]]) if (on && !mpG("con")) for (const g of mpKTurno(kind)) for (let i = 2; i < g.pts.length; i += 2) { const ax = g.pts[i-2], ay = g.pts[i-1], dx = g.pts[i] - ax, dy = g.pts[i+1] - ay, l2 = dx*dx + dy*dy;
    const u = l2 ? Math.max(0, Math.min(1, ((wx - ax)*dx + (wy - ay)*dy)/l2)) : 0, d = Math.hypot(ax + u*dx - wx, ay + u*dy - wy); if (d < bd) { bd = d; best = g; } }
  return best; }
function mpInfoK(el){ const g = mpKMappa(MP.selL.kind).find(g=>g.k === MP.selL.k); if (!g) { MP.selL = null; el.hidden = true; return; } const K = MP_KIND[g.kind];
  el.hidden = false; el.textContent = ""; const b = document.createElement("b"), dot = document.createElement("i"); dot.className = "mpDot"; dot.style.background = g.l.col || K.col; b.append(dot, mpNomeK(g.l));
  const t = document.createElement("small"); t.textContent = g.kind === "spostamenti" ? (g.l.min ? g.l.min + " min" : "durata da scrivere") + " · " + (MP_MEZZO[g.l.mezzo] || MP_MEZZO.auto)[0].toLowerCase() : (g.km < 1 ? Math.round(g.km*1000) + " m" : mpKm(g.km)) + " · " + (g.kind === "manovre" ? "instradamento di manovra" : "camminamento") + (g.aria && g.kind === "manovre" ? " · in linea d'aria" : ""); el.append(b, t);
  const az = document.createElement("div"), bm = document.createElement("button"); az.className = "mpSelB"; bm.type = "button"; bm.className = "sm"; bm.textContent = cuMappa() ? "Modifica" : "Apri";
  bm.addEventListener("click", ()=>{ if (g.l.id) mpKAperte.add(g.l.id); apriSet(K.pag); }); az.append(bm); el.append(az); }
function mpSetK(C, kind){ const B = bozzaMap || (bozzaMap = mpImp()), K = MP_KIND[kind]; if (!Array.isArray(B[kind])) B[kind] = [];
  const n = document.createElement("p"); n.className = "iNota"; n.textContent = kind === "spostamenti" ? "Spostamenti in auto, traghetto o autozug da un punto a un altro. Ognuno vale nei due sensi, andata e ritorno (la vettura su treno resta un'attività a parte). Per ora vanno in linea d'aria: per questo non hanno km ma la durata in minuti. Sulla Mappa li vedi con la casella Spostamenti." : kind === "manovre" ? "Come le linee, ma per le manovre negli scali: da un punto a un altro (segnali bassi, fasci, stazioni, punti tuoi). Seguono i binari se c'è un percorso, altrimenti vanno in linea d'aria; puoi anche sceglierla tu. Sulla Mappa li vedi con la casella Instradamenti di manovra." : "Percorsi a piedi da un punto a un altro, in linea retta. Sulla Mappa li vedi con la casella Camminamenti."; C.append(n);
  if (!MP.tutte) { const w = document.createElement("p"); w.className = "hint"; w.textContent = "Carico l'elenco delle stazioni…"; C.append(w); mpIndice().then(()=>{ if (setPag === K.pag) disegnaSet(); }).catch(()=>{ w.textContent = "Elenco delle stazioni non trovato."; }); return; }
  const h = document.createElement("h3"); h.className = "yH"; h.textContent = K.tit; C.append(h);
  if (!B[kind].length) { const v = document.createElement("p"); v.className = "hint"; v.textContent = kind === "manovre" ? "Nessun instradamento di manovra." : kind === "spostamenti" ? "Nessuno spostamento." : "Nessun camminamento."; C.append(v); }
  B[kind].forEach((l, li)=>{ if (!l.id) l.id = fdId(kind[0]); const box = document.createElement("div"), ap = mpKAperte.has(l.id); box.className = "sI mpLin";
    const t = document.createElement("div"); t.className = "mpLinT"; const bb = document.createElement("b"), dot = document.createElement("i"); dot.className = "mpDot"; dot.style.background = l.col || K.col; bb.append(dot, mpNomeK(l));
    const p = MP.rete ? mpPercK(kind, l) : null, sm = document.createElement("small"); sm.textContent = kind === "spostamenti" ? (l.min ? l.min + " min" : "durata da scrivere") + " · " + (MP_MEZZO[l.mezzo] || MP_MEZZO.auto)[0].toLowerCase() : p ? (p.km < 1 ? Math.round(p.km*1000) + " m" : mpKm(p.km)) + (p.aria && kind === "manovre" ? " · in linea d'aria" : "") : "da " + l.da + " a " + l.a;
    const tx = document.createElement("div"); tx.className = "mpLinA"; tx.setAttribute("role", "button"); tx.tabIndex = 0; tx.setAttribute("aria-expanded", String(ap)); tx.append(bb, sm);
    const apri = () => { if (mpKAperte.has(l.id)) mpKAperte.delete(l.id); else mpKAperte.add(l.id); disegnaSet(); };
    tx.addEventListener("click", apri); tx.addEventListener("keydown", e=>{ if (e.key === "Enter" || e.key === " ") { e.preventDefault(); apri(); } });
    const cv = document.createElement("button"); cv.type = "button"; cv.className = "sm"; cv.setAttribute("aria-label", ap ? "Chiudi" : "Apri"); cv.innerHTML = '<i class="fi ' + (ap ? "su" : "giu") + '" aria-hidden="true"></i>'; cv.addEventListener("click", apri);
    const x = document.createElement("button"); x.type = "button"; x.className = "sm"; x.setAttribute("aria-label", "Togli " + mpNomeLinea(l)); x.innerHTML = '<i class="fi x" aria-hidden="true"></i>';
    x.addEventListener("click", ()=>{ if (!doppio(x, "Tocca ancora")) return; B[kind].splice(li, 1); disegnaSet(); }); t.append(tx, cv, x); box.append(t); mpDaSistemare(box, l, B);
    if (!ap) { box.classList.add("chiusa"); C.append(box); return; }
    { const nr = document.createElement("div"); nr.className = "mpLinCol"; const ne = document.createElement("span"); ne.className = "u"; ne.textContent = "Nome"; const ni = document.createElement("input"); ni.className = "mpKNm"; ni.maxLength = 60; ni.autocomplete = "off"; ni.placeholder = kind === "manovre" ? "Es. Sgancio e deposito" : kind === "camminamenti" ? "Es. Dal deposito al fascio" : "Es. Auto per il deposito"; ni.value = mpNomeK(l); ni.setAttribute("aria-label", "Nome");
      ni.addEventListener("input", ()=>{ const v = mpNomeTuo(ni.value, l); if (v) l.nome = v; else delete l.nome; }); ni.addEventListener("blur", ()=>{ if (!ni.value.trim()) ni.value = mpNomeK(l); }); nr.append(ne, ni); box.append(nr); } /* (21/12, Cesare) ogni instradamento ha un nome suo */
    { const lr = document.createElement("div"); lr.className = "mpKLoc"; const au = MP.rete ? mpKLoc({da:l.da, a:l.a, daRif:l.daRif, aRif:l.aRif}, B) : [null, null]; /* (21/12, Cesare) località di partenza e di arrivo: anche due diverse */
      for (const [kk, et, j] of [["locDa", "Località di partenza", 0], ["locA", "Località di arrivo", 1]]) { const w = document.createElement("div"), lb = document.createElement("small"), i = document.createElement("input"); lb.textContent = et; i.autocomplete = "off"; i.value = l[kk] || ""; i.placeholder = au[j] || "Località"; i.setAttribute("aria-label", et);
        i.addEventListener("input", ()=>{ const v = i.value.trim(); if (v) l[kk] = mpNomeEsatto(v) || v; else delete l[kk]; }); w.append(lb, i); lr.append(w); mpSuggSotto(i, w, v=>{ l[kk] = v; }); }
      box.append(lr); }
    if (kind === "spostamenti") { const mr = document.createElement("div"); mr.className = "mpLinCol"; const me = document.createElement("span"); me.className = "u"; me.textContent = "Mezzo"; mr.append(me);
      for (const [k, [nm]] of Object.entries(MP_MEZZO)) { const on = (l.mezzo || "auto") === k, bn = document.createElement("button"); bn.type = "button"; bn.className = "sm mpNaz" + (on ? " on" : ""); bn.setAttribute("aria-pressed", String(on)); bn.innerHTML = mpMezzoSvg(k); bn.append(nm); bn.addEventListener("click", ()=>{ l.mezzo = k; disegnaSet(); }); mr.append(bn); }
box.append(mr); }
    {const dr = document.createElement("div"); dr.className = "mpLinCol"; const de = document.createElement("span"); de.className = "u"; de.textContent = "Durata"; const di = document.createElement("input"); di.inputMode = "numeric"; di.className = "mpMin"; di.maxLength = 4; di.value = l.min || ""; di.setAttribute("aria-label", "Durata in minuti");
      di.addEventListener("input", ()=>{ const v = parseInt(di.value, 10); if (v > 0 && v < 10000) l.min = v; else delete l.min; }); const du = document.createElement("span"); du.className = "u"; du.textContent = "minuti"; dr.append(de, di, du); box.append(dr); } /* (21/12, Cesare) durata standard per tutti */
    if (kind === "manovre") { const ar = document.createElement("label"); ar.className = "mpKAria"; const ci = document.createElement("input"); ci.type = "checkbox"; ci.checked = !!l.aria; ci.addEventListener("change", ()=>{ if (ci.checked) l.aria = true; else delete l.aria; disegnaSet(); }); ar.append(ci, "In linea d'aria"); box.append(ar); }
    { const az = document.createElement("div"); az.className = "mpLinB"; const dz = document.createElement("button"); dz.type = "button"; dz.className = "sm"; dz.textContent = (l.via || []).length ? "Ridisegna il percorso" : "Disegna il percorso"; dz.addEventListener("click", ()=>mpLineaDisegna(li, kind)); az.append(dz); box.append(az); }
    const cr = document.createElement("div"); cr.className = "mpLinCol"; const ce = document.createElement("span"); ce.className = "u"; ce.textContent = "Colore"; cr.append(ce);
    MP_LCOL.forEach(c=>{ const on = c === (l.col || K.col), bc = document.createElement("button"); bc.type = "button"; bc.className = "mpCol" + (on ? " on" : ""); bc.style.background = c; bc.setAttribute("aria-label", "Colore"); bc.setAttribute("aria-pressed", String(on)); bc.addEventListener("click", ()=>{ l.col = c; disegnaSet(); }); cr.append(bc); });
    box.append(cr); C.append(box); });
  // aggiungi: da e a sono stazioni o punti della mappa (anche segnali bassi); appena sono giusti si disegna subito, senza salvare prima
  const ag = document.createElement("div"); ag.className = "sI"; const ha = document.createElement("h3"); ha.textContent = kind === "manovre" ? "Nuovo instradamento" : kind === "spostamenti" ? "Nuovo spostamento" : "Nuovo camminamento"; ag.append(ha);
  const nn = document.createElement("input"); nn.id = "mpK_nm"; nn.className = "mpKNm"; nn.maxLength = 60; nn.autocomplete = "off"; nn.placeholder = "Nome"; nn.setAttribute("aria-label", "Nome"); ag.append(nn);
  const fd = document.createElement("div"); fd.className = "mpKA"; const di = document.createElement("input"), ai = document.createElement("input"); di.id = "mpK_da"; ai.id = "mpK_a"; di.autocomplete = ai.autocomplete = "off"; di.placeholder = "Da"; ai.placeholder = "A"; di.setAttribute("aria-label", "Da"); ai.setAttribute("aria-label", "A");
  const az = document.createElement("div"); az.className = "btns"; const bA = document.createElement("button"); bA.type = "button"; bA.className = "sm"; bA.textContent = "Aggiungi";
  const bD = document.createElement("button"); bD.type = "button"; bD.className = "sm"; bD.textContent = "Disegna sulla mappa"; bD.hidden = true;
  const pronti = () => { const da = mpNomeEsatto(di.value), a = mpNomeEsatto(ai.value); bD.hidden = !(da && a && da !== a); if (!nn.dataset.mio) nn.value = da && a && da !== a ? mpNomeAuto({da, a}) : ""; };
  nn.addEventListener("input", ()=>{ if (nn.value.trim()) nn.dataset.mio = "1"; else delete nn.dataset.mio; });
  fd.append(di, ai); ag.append(fd); mpSuggSotto(di, ag, pronti, true); mpSuggSotto(ai, ag, pronti, true); for (const i of [di, ai]) { i.addEventListener("input", pronti); i.addEventListener("change", pronti); }
  const aggiungi = () => { const da = mpNomeEsatto(di.value), a = mpNomeEsatto(ai.value);
    if (!da || !a) { setErr = "“" + (!da ? di.value : ai.value).trim() + "” non è una stazione né un punto della mappa: scegli un nome dai suggerimenti."; return -1; }
    if (da === a) { setErr = "Partenza e arrivo sono lo stesso punto."; return -1; }
    const l = {id:fdId(kind[0]), da, a, col:K.col, ...(kind === "spostamenti" ? {mezzo:"auto"} : {})}; for (const [nm, r] of [["da", "daRif"], ["a", "aRif"]]) { const g = mpRifDi(l[nm], B); if (g) l[r] = g; } if (K.via) l.via = []; if (MP.rete) { const lc = mpKLoc(l, B); if (lc[0]) l.locDa = lc[0]; if (lc[1]) l.locA = lc[1]; }
    const nv = mpNomeTuo(nn.value, l); if (nv) l.nome = nv; B[kind].push(l); mpKAperte.add(l.id); setErr = ""; return B[kind].length - 1; };
  bA.addEventListener("click", ()=>{ aggiungi(); disegnaSet(); });
  bD.addEventListener("click", ()=>{ const i = aggiungi(); if (i < 0) { disegnaSet(); return; } mpLineaDisegna(i, kind); });
  az.append(bA, bD); ag.append(az); C.append(ag); }
// tempo medio arrivato con un file: vale quello con più viaggi (rv = il file ha la linea al contrario)
function mpMedUnisci(m, x, rv){ for (const [c, n, d, q] of [["med", "viaggi", "medR", "viaggiR"], ["medR", "viaggiR", "med", "viaggi"]]) { const v = +x[rv ? d : c], w = +x[rv ? q : n] || 0; if (!(v > 0) || (m[c] && (+m[n] || 0) > w)) continue; m[c] = v; if (w) m[n] = w; else delete m[n]; } }
function mpImporta(j, rimetti){ const o = mpImp(); let n = 0; const nomi = new Set((o.poi || []).map(p=>p.nome)), P = mpImpPiano(j, rimetti);
  const unisci = (k, nuovo) => { const L = Array.isArray(o[k]) ? o[k] : (o[k] = []);
    for (const x of Array.isArray(j[k]) ? j[k] : []) { const e = P.get(x); if (!e || e === "e") continue; const i = x.id ? L.findIndex(y=>y.id === x.id) : -1;
      if (i >= 0) { const m = L[i], y = e === "t" ? m : x; if (k === "linee") { const T = mpTempiUnisci(m.tempi, x.tempi), R = mpTempiUnisci(m.tempiR, x.tempiR), g = {med:m.med, viaggi:m.viaggi, medR:m.medR, viaggiR:m.viaggiR}; mpMedUnisci(g, x, false); delete x.ult; if (m.ult) y.ult = m.ult; y.tempi = T; y.tempiR = R; if (!T.length) delete y.tempi; if (!R.length) delete y.tempiR; for (const c in g) if (g[c] != null) y[c] = g[c]; else delete y[c]; } /* (21/12, Cesare) la tua ultima percorrenza resta, i tempi si uniscono */
        L[i] = y; if (e !== "t") n++; continue; }
      if (!nuovo(x)) continue; L.push(x); n++; } };
  unisci("poi", p=>{ if (!p.nome || nomi.has(p.nome)) return false; if (!p.id) p.id = fdId("p");
    if (p.lat != null && p.lon != null && (p.x == null || p.y == null)) { p.x = Math.round(mpX(p.lon)); p.y = Math.round(mpY(p.lat)); } else if (p.x != null && p.lat == null) Object.assign(p, mpGeo(p.x, p.y)); return p.x != null; });
  for (const k of ["linee", "manovre", "camminamenti", "spostamenti"]) unisci(k, x=>{ if (!x.da || !x.a) return false; if (!x.id) x.id = fdId(k[0]);
    if (k === "linee") { delete x.ult; const m = (o.linee || []).find(y=>!y.unita && mpChiaveGruppo(y) === mpChiaveGruppo(x)); if (m) { const rv = mpChiaveLinea(m) !== mpChiaveLinea(x); m.tempi = mpTempiUnisci(m.tempi, rv ? x.tempiR : x.tempi); m.tempiR = mpTempiUnisci(m.tempiR, rv ? x.tempi : x.tempiR); if (!m.tempi.length) delete m.tempi; if (!m.tempiR.length) delete m.tempiR; mpMedUnisci(m, x, rv); return false; } } return true; });
  unisci("binari", b=>{ if (!Array.isArray(b.pts) || b.pts.length < 2) return false; if (!b.id) b.id = fdId("b"); return true; }); /* (21/12, Cesare) binari aggiunti */
  mpUnisciSensi(o.linee); // (20/12) file di prima: i sensi opposti diventano la stessa linea
  for (const l of o.linee) for (const nm of [l.da, l.a]) if (!o.pref.includes(nm)) o.pref.push(nm); // le linee vanno tra località preferite
  o.sigle = Object.assign({}, j.sigle && typeof j.sigle === "object" ? j.sigle : {}, o.sigle || {}); // le mie sigle restano
  mpSalvaImpL(o, true); MP.linP = null; MP.kP = null; MP.pref = new Set(o.pref); mpPoiTutte(); if (MP.rete) mpRicarica(); return n; }
for (const [id, k] of [["mpBinC", "bin"], ["mpStzC", "staz"], ["mpLunC", "lungo"], ["mpManC", "man"], ["mpCamC", "cam"], ["mpSpoC", "spo"], ["mpPoiC", "poi"], ["mpOraC", "ora"], ["mpPrsC", "pre"], ["mpTisoC", "tiso"]]) { const c = $(id); if (c) c.addEventListener("change", ()=>{ mpVis[k] = c.checked; if (k === "tiso") { MP.tisoR = null; if (!c.checked) $("mpTisoH").hidden = true; } try { localStorage.setItem(MP_VISK, JSON.stringify(mpVis)); } catch(e) {} if (!c.checked && MP.selL && MP.selL.kind) { MP.selL = null; mpInfo(); } mpRidisegna(); }); }
// (20/12, Cesare) IMPOSTAZIONI › LOCOMOTIVE: elenco dei tipi di locomotiva, suggeriti nelle prestazioni delle linee (si salvano col Salva delle impostazioni)
function mpLocoTutte(B){ return [...new Set([...(B.loco || []), ...(B.linee || []).flatMap(l=>(l.prest || []).flatMap(p=>mpLocoL(p._loco != null ? p._loco : p.loco)))])].filter(Boolean); }
function mpSuggLoco(inp, cont, B, p){ const L = document.createElement("div"); L.className = "mpQL mpSg"; L.hidden = true; cont.append(L);
  const agg = () => { const v = inp.value, i = v.lastIndexOf(","), pre = i >= 0 ? v.slice(0, i + 1) + " " : "", q = v.slice(i + 1).trim().toLowerCase(), gia = new Set(mpLocoL(v.slice(0, i + 1)).map(x=>x.toLowerCase()));
    const c = mpLocoTutte(B).filter(x=>!gia.has(x.toLowerCase()) && x.toLowerCase().replace(/[^a-z0-9]/g, "").includes(q.replace(/[^a-z0-9]/g, "")) && x.toLowerCase() !== q).slice(0, 8);
    L.textContent = ""; L.hidden = !c.length;
    for (const x of c) { const b = document.createElement("button"); b.type = "button"; b.textContent = x; b.addEventListener("pointerdown", e=>e.preventDefault());
      b.addEventListener("click", ()=>{ inp.value = pre + x; p._loco = inp.value; agg(); }); L.append(b); } };
  inp.addEventListener("input", agg); inp.addEventListener("focus", agg); inp.addEventListener("blur", ()=>setTimeout(()=>{ L.hidden = true; }, 250)); }
function mpSetLoco(C){ const B = bozzaMap || (bozzaMap = mpImp()); if (!Array.isArray(B.loco)) B.loco = [];
  const n = document.createElement("p"); n.className = "iNota"; n.textContent = "I tipi di locomotiva che usi. Compaiono come suggerimenti quando scrivi le prestazioni delle linee (Impostazioni › Linee). Una locomotiva scritta in una linea entra da sola in questo elenco."; C.append(n);
  const uso = x => (B.linee || []).filter(l=>(l.prest || []).some(p=>mpLocoL(p._loco != null ? p._loco : p.loco).some(y=>y.toLowerCase() === x.toLowerCase()))).length;
  const box = document.createElement("div"); box.className = "sI mpPref"; const tutte = mpLocoTutte(B).sort((a, b)=>a.localeCompare(b, "it", {numeric:true}));
  for (const x of tutte) { const r = document.createElement("div"); r.className = "mpPrefR"; const t = document.createElement("span"); t.textContent = x; r.append(t); const u = uso(x);
    if (u) { const sm = document.createElement("small"); sm.className = "mpBaseE"; sm.textContent = "in " + u + (u === 1 ? " linea" : " linee"); r.append(sm); }
    else { const b = document.createElement("button"); b.type = "button"; b.className = "sm"; b.setAttribute("aria-label", "Togli " + x); b.innerHTML = '<i class="fi x" aria-hidden="true"></i>'; b.addEventListener("click", ()=>{ B.loco = B.loco.filter(y=>y !== x); disegnaSet(); }); r.append(b); }
    box.append(r); }
  if (!tutte.length) { const v = document.createElement("p"); v.className = "hint"; v.textContent = "Nessuna locomotiva."; box.append(v); }
  const ar = document.createElement("div"); ar.className = "mpPrefA"; const ai = document.createElement("input"); ai.id = "sMp_loco"; ai.autocomplete = "off"; ai.placeholder = "Es. E.483 o Re 474"; ai.setAttribute("aria-label", "Aggiungi una locomotiva");
  const ab = document.createElement("button"); ab.type = "button"; ab.className = "sm"; ab.textContent = "Aggiungi";
  const metti = () => { const v = ai.value.trim(); if (!v) return; if (mpLocoTutte(B).some(y=>y.toLowerCase() === v.toLowerCase())) { setErr = v + " c'è già."; disegnaSet(); return; } setErr = ""; B.loco.push(v); disegnaSet(); setTimeout(()=>{ const i = $("sMp_loco"); if (i) i.focus(); }, 0); };
  ab.addEventListener("click", metti); ai.addEventListener("keydown", e=>{ if (e.key === "Enter") { e.preventDefault(); metti(); } });
  ar.append(ai, ab); box.append(ar); C.append(box); }

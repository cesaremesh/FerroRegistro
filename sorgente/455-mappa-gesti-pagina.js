// --- gesti: trascina, pizzica, rotellina, doppio tocco; un tocco su una stazione la mostra ---
function mpGesti(cv){
  const P = new Map(); let ini = null, mosso = false, ultimo = 0, lpT = 0, lungo = false, drag = -1, d0 = null;
  const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const zoomA = (f, sx, sy) => { const V = MP.vista, W = cv.clientWidth, H = cv.clientHeight, wx = V.cx + (sx - W/2)/V.s, wy = V.cy - (sy - H/2)/V.s;
    V.s = Math.max(2e-5, Math.min(MP_ZMAX, V.s * f)); V.cx = wx - (sx - W/2)/V.s; V.cy = wy + (sy - H/2)/V.s; mpRidisegna(); };
  cv.addEventListener("pointerdown", e=>{ cv.setPointerCapture(e.pointerId); P.set(e.pointerId, pt(e)); mosso = false; lungo = false; clearTimeout(lpT);
    if (P.size === 1) { const p0 = pt(e); d0 = p0; drag = MP.dis && (MP.dis.tool || "perc") === "perc" && !MP.poiNuovo ? mpEdManiglia(p0[0], p0[1]) : -1; /* (21/12, Cesare) maniglie del percorso */
      lpT = setTimeout(()=>{ if (mosso || P.size !== 1) return; if (MP.dis) { if (drag >= 0) { lungo = true; mpEdTogli(drag); drag = -1; } return; } if (MP.poiNuovo || !MP.turno) return; const t = mpTrattaVicina(p0[0], p0[1]); if (!t) return; lungo = true; try { navigator.vibrate && navigator.vibrate(30); } catch(e) {} mpDisInizia(t); }, 600); } /* (21/12, Cesare) Mappa turno: tenendo premuto su una tratta la ridisegni solo per quel turno; i punti nuovi solo nell'editor */
    ini = P.size === 2 ? (()=>{ const [a, b] = [...P.values()]; return {d:Math.hypot(a[0]-b[0], a[1]-b[1]), m:[(a[0]+b[0])/2, (a[1]+b[1])/2]}; })() : null; });
  cv.addEventListener("pointermove", e=>{ if (!P.has(e.pointerId)) return; const prima = P.get(e.pointerId), ora = pt(e); P.set(e.pointerId, ora);
    if (P.size === 1 && drag >= 0 && MP.dis) { if (Math.abs(ora[0] - d0[0]) + Math.abs(ora[1] - d0[1]) > 4) { mosso = true; clearTimeout(lpT); } if (mosso) { MP.dis.drag = {i:drag, sx:ora[0], sy:ora[1]}; mpRidisegna(); } return; }
    if (P.size === 1) { const dx = ora[0] - prima[0], dy = ora[1] - prima[1]; if (Math.abs(dx) + Math.abs(dy) > 0) { if (Math.abs(dx) + Math.abs(dy) > 2) { mosso = true; clearTimeout(lpT); } MP.vista.cx -= dx/MP.vista.s; MP.vista.cy += dy/MP.vista.s; mpRidisegna(); } }
    else if (P.size === 2 && ini) { const [a, b] = [...P.values()], d = Math.hypot(a[0]-b[0], a[1]-b[1]), m = [(a[0]+b[0])/2, (a[1]+b[1])/2]; mosso = true; clearTimeout(lpT);
      MP.vista.cx -= (m[0] - ini.m[0])/MP.vista.s; MP.vista.cy += (m[1] - ini.m[1])/MP.vista.s; zoomA(d/ini.d, m[0], m[1]); ini = {d, m}; } });
  const su = e => { if (!P.has(e.pointerId)) return; const p = P.get(e.pointerId); P.delete(e.pointerId); if (P.size < 2) ini = null; clearTimeout(lpT); if (lungo) { lungo = false; drag = -1; return; }
    if (drag >= 0) { const i = drag; drag = -1; if (mosso && MP.dis) { mpEdMolla(i, p[0], p[1]); return; } if (MP.dis) MP.dis.drag = null; }
    if (!mosso && P.size === 0) { const ora = frOraVera(); if (ora - ultimo < 300) { zoomA(2, p[0], p[1]); ultimo = 0; return; } ultimo = ora; mpTocco(p[0], p[1]); } };
  cv.addEventListener("pointerup", su); cv.addEventListener("pointercancel", e=>{ P.delete(e.pointerId); ini = null; drag = -1; if (MP.dis) MP.dis.drag = null; });
  cv.addEventListener("wheel", e=>{ e.preventDefault(); const p = pt(e); zoomA(Math.exp(-e.deltaY/300), p[0], p[1]); }, {passive:false});
}
function mpTocco(sx, sy){ const cv = $("mpCv"), V = MP.vista, W = cv.clientWidth, H = cv.clientHeight, wx = V.cx + (sx - W/2)/V.s, wy = V.cy - (sy - H/2)/V.s;
  if (MP.poiNuovo) return; { const t = !!MP.turno && !MP.dis && itToccoFm(sx, sy); if (t || MP.selFm) { MP.selFm = t; if (t) MP.sel = MP.selL = MP.selP = null; mpInfo(); if (t) return; } }
  if (MP.turno && !MP.dis && mpVis.tiso && !$("mpTisoC").parentNode.hidden && mpTisoTocca(wx, wy, 22/V.s)) return; /* (23/12, Cesare) raggio d'azione dal punto toccato */
  let best = null, bd = 22/V.s; const ICS = typeof icPronto !== "undefined" && icAcceso() ? icStaz() : null; for (const s of ICS || MP.rete.S) { const d = Math.hypot(s.x - wx, s.y - wy); if (d < bd) { bd = d; best = s; } }
  if (MP.dis) { const D = MP.dis, tl = D.tool || "perc"; /* (21/12, Cesare) mappa di modifica: strumenti */
    if (tl === "rig") { const g = mpAggancia(wx, wy, 16/V.s); D.rig = D.rig && D.rig.length === 1 ? [D.rig[0], g] : [g]; mpDisTesto(); mpRidisegna(); return; }
    if (tl === "sposta") { let b = null, bd = 22/V.s; for (const s of MP.rete.S) if (s.poi) { const d = Math.hypot(s.x - wx, s.y - wy); if (d < bd) { bd = d; b = s; } }
      if (b) { MP.poiNuovo = {x:b.x, y:b.y, mod:b, mir:true}; V.cx = b.x; V.cy = b.y; V.s = Math.max(V.s, 0.5); mpInfo(); mpRidisegna(); setTimeout(()=>$("mpSel").scrollIntoView({block:"nearest", behavior:"smooth"}), 60); } else msg("Tocca uno dei tuoi punti per spostarlo."); return; }
    if (tl === "bin") { mpBinTocca(wx, wy); return; }
    if (D.ed) { const b = mpBinVicino(wx, wy, 14/V.s); MP.selB = b ? b.bid : null; MP.sel = b ? null : best; mpInfo(); mpRidisegna(); return; }
    if (best) mpLineaTocca(best); return; } /* (21/12, Cesare) navigatore: partenza, arrivo, poi tappe nel punto giusto del percorso */
  if (dlAcceso() && !(best && !MP.turno && (MP.pref.has(best.nome) || best === MP.base) && bd*V.s <= 12)) { const t = dlVicina(wx, wy, 18/V.s); if (!t && lvFianco()) return; dlTocca(t); if (t) { MP.sel = MP.selL = null; mpInfo(); mpRidisegna(); return; } } else dlTocca(null);
  if (pvVista()) { MP.selP = pvTocca(wx, wy, 18/V.s); if (MP.selP) { MP.sel = MP.selL = null; mpInfo(); mpRidisegna(); return; } }
  const lin = !pvVista() && !(typeof icPronto !== "undefined" && icAcceso() && best) && (mpG("lin") || mpG("con")) && !(best && (MP.pref.has(best.nome) || best === MP.base) && bd*V.s <= 12) ? mpLineaVicina(wx, wy, 14/V.s) : null; // sulla linea vince la linea, tranne le località preferite
  const kk = !lin && !(best && (MP.pref.has(best.nome) || best === MP.base || best.poi) && bd*V.s <= 12) ? mpKVicina(wx, wy, 14/V.s) : null; // instradamenti di manovra e camminamenti
  if (lin) { MP.sel = null; MP.selL = {k:lin.k}; } else if (kk) { MP.sel = null; MP.selL = {k:kk.k, kind:kk.kind}; } else { MP.sel = MP.turno ? null : best; MP.selL = null; } mpInfo(); mpRidisegna(); }
const MP_TIPO = ["Stazione", "Fermata", "Scalo", "Posto di servizio", "Stazione merci", "Fascio", "Ufficio", "Deposito locomotive", "Località", "Segnale basso"], MP_POIT = [8, 0, 1, 2, 5, 6, 7, 9];
function mpPoiTutte(){ if (!MP.tutte) return; MP.tutte = MP.tutte.filter(s=>!s.poi).concat((mpImp().poi || []).map(p=>({nome:p.nome, t:p.t, alias:[], k:mpNorm(p.nome), ka:[], q:null, poi:true}))); }
// (20/12, Cesare) punti aggiunti a mano sulla mappa (località generica, stazione, fermata, scalo, fascio, ufficio, deposito loc): si tiene premuto sulla mappa dove metterlo.
// Può diventare la base operativa: la vecchia base resta una località come le altre.
function mpPoiInizia(sx, sy){ if (cuNo()) return; const cv = $("mpCv"), V = MP.vista, W = cv.clientWidth, H = cv.clientHeight; const px = V.cx + (sx - W/2)/V.s, py = V.cy - (sy - H/2)/V.s; MP.poiNuovo = {x:px, y:py, mir:true}; V.cx = px; V.cy = py; V.s = Math.max(V.s, 0.5); MP.sel = null; MP.selL = null; /* (21/12, Cesare) il punto va sotto il mirino al centro */
  try { navigator.vibrate && navigator.vibrate(30); } catch(e) {} mpInfo(); mpRidisegna(); setTimeout(()=>$("mpSel").scrollIntoView({block:"nearest", behavior:"smooth"}), 60); }
// (20/12, Cesare) pittogrammi dei punti: deposito loc = locomotiva, fascio = segnale ferroviario, ufficio = casetta quadrata, sede = sagoma dell'edificio principale
const MP_PITTO = {
  0: "M3 11h18M5 11l7-5 7 5M6 11v8M18 11v8M3 19h18",
  1: "M12 21V10M8 4h8v6H8z",
  2: "M3 8h18M3 13h18M3 18h18M7 6v14M17 6v14",
  5: "M12 21V12M9 21h6M8.5 7.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0",
  6: "M5 20V10l7-5 7 5v10zM5 20h14M10 20v-5h4v5",
  7: "M1 16.5V10.5L4.5 7h15l3.5 3.5v6zM4 10.5h3.5M16.5 10.5H20M10 10.5h4M9 7l2.5-3h4M5.5 19a1.3 1.3 0 1 0 0.01 0M8.5 19a1.3 1.3 0 1 0 0.01 0M15.5 19a1.3 1.3 0 1 0 0.01 0M18.5 19a1.3 1.3 0 1 0 0.01 0",
  9: "M8.5 3h4.5l4 4v12H7V4.5A1.5 1.5 0 0 1 8.5 3zM5 19h14v2.5H5zM10.3 7.5a1.6 1.6 0 1 0 0.01 0M10.3 12.3a1.6 1.6 0 1 0 0.01 0M14.2 12.3a1.6 1.6 0 1 0 0.01 0",
  8: "M9.5 10a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z" };
const MP_SEDE = "M12 2L1 11h3v10h16V11h3z"; // (20/12, Cesare) base operativa: semplicemente una casa
const mpP2 = {}; const mpPath = d => mpP2[d] || (mpP2[d] = new Path2D(d));
const mpPoiCol = t => mpVar(t === 9 ? "--ink" : t === 6 ? "--mut" : t === 7 ? "--ok" : t === 5 ? "--err" : "--c-acc"); // (20/12, Cesare) segnali bassi bianchi, uffici grigi, depositi verdi, fasci rossi
function mpPitto(x, cx, cy, t, col, bg){ x.save(); x.beginPath(); x.arc(cx, cy, 13, 0, 7); x.fillStyle = bg; x.fill(); x.lineWidth = 1.5; x.strokeStyle = col; x.stroke();
  x.translate(cx - 9, cy - 9); x.scale(.75, .75); x.lineWidth = 2.2; x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = col; x.stroke(mpPath(MP_PITTO[t] || MP_PITTO[8])); x.restore(); }
function mpSede(x, cx, cy, col, bg){ x.save(); x.translate(cx - 14, cy - 16); x.scale(1.2, 1.2); const p = mpPath(MP_SEDE); x.lineJoin = "round"; x.lineWidth = 3; x.strokeStyle = bg; x.stroke(p); x.fillStyle = col; x.fill(p);
  x.fillStyle = bg; x.fillRect(10, 14, 4, 7); x.restore(); }
function mpPoiQ(nome, q){ const p = (mpImp().poi || []).find(p=>p.nome === nome); return p ? [p.nome, p.x/MP_R*180/Math.PI/q, mpLat(p.y)/q] : null; }
function mpInfoPoi(el){ el.hidden = false; el.textContent = ""; const P = MP.poiNuovo, M = P.mod, b = document.createElement("b"); b.textContent = M ? "Modifica " + M.nome : "Nuovo punto"; el.append(b);
  const az = document.createElement("div"), no = document.createElement("button"); az.className = "mpSelB"; no.type = "button"; no.className = "sm"; no.textContent = "Annulla";
  no.addEventListener("click", ()=>{ MP.poiNuovo = null; if (M) MP.sel = M; mpInfo(); mpRidisegna(); });
  // (20/12, Cesare) nomi dei punti: "<sigla della località>-<nome>", es. DO2-DepLoc; la sigla della località più vicina è già scritta, tutto si può cambiare a mano
  const loc = mpLocVicina(P.x, P.y), pre = loc ? mpSigla(loc.nome) + "-" : "";
  const f = document.createElement("div"), nm = document.createElement("input"); f.className = "mpPoiF"; nm.id = "mpPoiN"; nm.maxLength = 60; nm.placeholder = "Nome del punto"; nm.setAttribute("aria-label", "Nome del punto"); nm.autocomplete = "off"; nm.value = P.bz ? P.bz.n : M ? M.nome : pre;
  const ti = document.createElement("select"); ti.id = "mpPoiT"; ti.setAttribute("aria-label", "Tipo di località"); for (const k of MP_POIT) { const o = document.createElement("option"); o.value = k; o.textContent = MP_TIPO[k]; ti.append(o); } if (P.bz) ti.value = P.bz.t; else if (M) ti.value = String(M.t);
  const nu = document.createElement("input"); nu.id = "mpPoiNum"; nu.inputMode = "numeric"; nu.maxLength = 8; nu.placeholder = "Numero del segnale"; nu.setAttribute("aria-label", "Numero del segnale basso"); nu.value = P.bz ? P.bz.u : M && M.num != null ? M.num : "";
  const sb = () => { nu.hidden = +ti.value !== 9; if (+ti.value === 9) { const m = /^([^-\s]*-)/.exec(nm.value); nm.value = (m ? m[1] : pre) + "s.b." + nu.value.trim(); } };
  ti.addEventListener("change", sb); nu.addEventListener("input", sb); nu.hidden = +ti.value !== 9;
  const bz = () => { P.bz = Object.assign(P.bz || {}, {n:nm.value, t:ti.value, u:nu.value}); }; nm.addEventListener("input", bz); ti.addEventListener("change", bz); nu.addEventListener("input", bz);
  f.append(nm, ti, nu); el.append(f);
  { const ag = document.createElement("p"); ag.className = "mpAgT"; ag.id = "mpAgT"; ag.setAttribute("role", "status"); ag.textContent = "Sposta la mappa sotto il mirino."; el.append(ag); } /* (21/12, Cesare) mirino e aggancio */
  const lw = document.createElement("div"), li = document.createElement("input"); lw.className = "mpPoiF"; li.id = "mpPoiL"; li.autocomplete = "off"; li.placeholder = "Località"; li.setAttribute("aria-label", "Località del punto");
  { const pm = M ? (mpImp().poi || []).find(p=>(M.pid && p.id === M.pid) || p.nome === M.nome) : null; const lp = mpLocPref(P.x, P.y); li.value = P.bz && P.bz.l != null ? P.bz.l : pm && pm.loc ? pm.loc : lp ? lp.nome : ""; }
  li.addEventListener("input", ()=>{ bz(); P.bz.l = li.value; }); lw.append(li); el.append(lw); mpSuggSotto(li, lw, v=>{ bz(); P.bz.l = v; }); /* (21/12, Cesare) località del punto: la più vicina, si può cambiare */
  const bl = document.createElement("label"); bl.className = "mpPoiB"; const bc = document.createElement("input"); bc.type = "checkbox"; bc.id = "mpPoiB"; bc.checked = !!(M && MP.base === M); bl.append(bc, " È la base operativa" + (MP.base && MP.base !== M ? " (al posto di " + MP.base.nome + ")" : "")); el.append(bl);
  const ok = document.createElement("button"); ok.type = "button"; ok.className = "sm go"; ok.textContent = "Salva";
  ok.addEventListener("click", ()=>{ const n = nm.value.trim(), t = +ti.value, num = nu.value.trim(); if (!n || n === pre.trim()) { msg("Scrivi il nome del punto."); nm.focus(); return; }
    if (t === 9 && !num) { msg("Scrivi il numero del segnale basso."); nu.focus(); return; }
    if (MP.rete.S.some(s=>s !== M && s.k === mpNorm(n))) { msg("C'è già una località con questo nome."); nm.focus(); return; } mpEdImpPush();
    const lv = li.value.trim(), lc = lv ? (mpNomeEsatto(lv) || lv) : "";
    const o = mpImp(), sg = /^([^-\s]+)-./.exec(n); if (sg && loc && sg[1] !== mpSigla(loc.nome, o)) (o.sigle || (o.sigle = {}))[loc.nome] = sg[1]; // la sigla cambiata a mano resta per quella località
    let s;
    if (M) { const p = (o.poi || []).find(p=>(M.pid && p.id === M.pid) || p.nome === M.nome); if (p) { p.nome = n; p.t = t; if (t === 9) p.num = num; else delete p.num; if (lc) p.loc = lc; else delete p.loc; if (Math.hypot(P.x - M.x, P.y - M.y) > 0.3) { p.x = Math.round(P.x); p.y = Math.round(P.y); Object.assign(p, mpGeo(P.x, P.y)); M.x = p.x; M.y = p.y; MP.perc.clear(); } } mpRinomina(o, M.nome, n); mpSalvaImpL(o);
      s = M; s.nome = n; s.k = mpNorm(n); s.t = t; s.num = t === 9 ? num : undefined; }
    else { const p = {id:fdId("p"), nome:n, t, ...mpGeo(P.x, P.y), x:Math.round(P.x), y:Math.round(P.y), ...(t === 9 ? {num} : {}), ...(lc ? {loc:lc} : {})}; o.poi = (o.poi || []).concat(p); mpSalvaImpL(o);
      s = {i:MP.rete.S.length, nome:n, x:p.x, y:p.y, t, alias:[], k:mpNorm(n), ka:[], poi:true, num:p.num, pid:p.id}; MP.rete.S.push(s); }
    mpPoiTutte(); MP.linP = null; MP.kP = null; MP.pref = new Set(mpImp().pref); MP.poiNuovo = null; MP.sel = s; if (!mpVis.poi) { mpVis.poi = true; try { localStorage.setItem(MP_VISK, JSON.stringify(mpVis)); } catch(e) {} mpOpzioni(); }
    if (bc.checked && MP.base !== s) { const o2 = mpImp(); o2.base = n; o2.pref = [n, ...o2.pref.filter(x=>x !== n)]; mpSalvaImpL(o2); mpRicarica(); renderMappa(); msg(n + " è la nuova base operativa."); return; }
    mpInfo(); mpRidisegna(); msg((M ? "Punto aggiornato: " : "Punto aggiunto: ") + n + "."); });
  az.append(no, ok); el.append(az); setTimeout(()=>{ nm.focus(); nm.setSelectionRange(nm.value.length, nm.value.length); }, 50); }
function mpInfo(){ const el = $("mpSel"); if (!el) return; if (MP.selFm && MP.turno && !MP.dis) { itInfoFm(el); return; } if (dlPronto) lvSegui(); if (MP.poiNuovo) { mpInfoPoi(el); return; } if (dlPronto && dlScelta && dlAcceso()) { dlInfo(el); return; } if (MP.selP && pvVista()) { pvInfo(el); return; } if (MP.selB && MP.dis && MP.dis.ed) { mpInfoBin(el); return; } if (MP.selL && !MP.sel && !MP.dis) { if (MP.selL.kind) mpInfoK(el); else mpInfoLinea(el); return; } const s = MP.turno && !MP.dis ? null : MP.sel; /* (22/12, Cesare) nella Mappa turno niente menu della località (base, preferite) */ el.hidden = !s; if (!s) return;
  el.textContent = ""; const b = document.createElement("b"); b.textContent = s.nome; const t = document.createElement("small"); t.textContent = MP_TIPO[s.t] + (s.t === 9 && s.num ? " n. " + s.num : "") + (s.alias.length ? " · " + s.alias.join(", ") : ""); el.append(b, t);
  const az = document.createElement("div"), pr = MP.pref.has(s.nome); az.className = "mpSelB";
  const bp = document.createElement("button"); bp.type = "button"; bp.className = "sm"; bp.textContent = pr ? "Togli dalle preferite" : "Aggiungi alle preferite";
  bp.addEventListener("click", ()=>{ const o = mpImp(); o.pref = pr ? o.pref.filter(n=>n !== s.nome) : o.pref.concat(s.nome); mpSalvaImpL(o); MP.pref = new Set(o.pref); mpInfo(); mpRidisegna(); });
  az.append(bp);
  if (s.poi && cuMappa()) { const bm = document.createElement("button"); bm.type = "button"; bm.className = "sm"; bm.textContent = "Modifica il punto"; bm.addEventListener("click", ()=>{ MP.poiNuovo = {x:s.x, y:s.y, mod:s, mir:true}; const V = MP.vista; V.cx = s.x; V.cy = s.y; V.s = Math.max(V.s, 0.5); MP.sel = null; mpInfo(); mpRidisegna(); }); az.append(bm); }
  if (s.poi && cuMappa()) { const bx = document.createElement("button"); bx.type = "button"; bx.className = "sm"; bx.textContent = "Elimina il punto";
    const usi = mpUsiPunto(s), ut = usi.length ? "Lo usano " + usi.join(", ") + ": resteranno da sistemare. Tocca ancora" : "Tocca ancora per eliminarlo";
    bx.addEventListener("click", ()=>{ if (!doppio(bx, ut)) return; mpEdImpPush(); const o = mpImp(); o.poi = (o.poi || []).filter(p=>p.nome !== s.nome); o.pref = o.pref.filter(n=>n !== s.nome); const eraB = o.base === s.nome; if (eraB) o.base = ""; mpSalvaImpL(o); if (eraB) { mpRicarica(); renderMappa(); return; }
      MP.rete.S = MP.rete.S.filter(x=>x !== s); MP.pref = new Set(o.pref); mpPoiTutte(); MP.linP = null; MP.kP = null; MP.sel = null; mpInfo(); mpRidisegna(); }); az.append(bx); }
  if (typeof icPronto !== "undefined" && icPronto) { const az0 = az; icScheda(s, el, az0); }
  if (!MP.base || MP.base !== s) { const bb = document.createElement("button"); bb.type = "button"; bb.className = "sm"; bb.textContent = "Usa come base operativa";
    bb.addEventListener("click", ()=>{ if (!doppio(bb, "Tocca ancora: ricarico la rete intorno a " + s.nome)) return; const o = mpImp(); o.base = s.nome; if (!o.pref.includes(s.nome)) o.pref.unshift(s.nome); mpSalvaImpL(o); mpRicarica(); renderMappa(); }); az.append(bb); }
  else { const sp = document.createElement("small"); sp.textContent = "Base operativa" + (MP.raggio ? " · rete caricata fino a " + MP.raggio + " km di binario" : ""); az.append(sp); }
  el.append(az); }
function mpCentra(box, zmax){ const cv = $("mpCv"); if (!cv) return; const W = cv.clientWidth, H = cv.clientHeight, v = mpAdatta(box, W, H, 40); if (zmax) v.s = Math.min(v.s, zmax); MP.vista = v; mpRidisegna(); }
function mpBoxTratte(T){ let b = [Infinity, Infinity, -Infinity, -Infinity]; for (const t of T) for (const s of [t.A && t.A.s, t.B && t.B.s]) if (s) { b = [Math.min(b[0], s.x), Math.min(b[1], s.y), Math.max(b[2], s.x), Math.max(b[3], s.y)]; }
  for (const t of T) if (t.pts) for (let i = 0; i < t.pts.length; i += 2) { b[0] = Math.min(b[0], t.pts[i]); b[2] = Math.max(b[2], t.pts[i]); b[1] = Math.min(b[1], t.pts[i+1]); b[3] = Math.max(b[3], t.pts[i+1]); }
  return isFinite(b[0]) ? b : null; }

// --- posizione finta della Simulazione, nella Mappa e nel Turno (fuori dalla Simulazione GEO non c'è e vale la stima dagli orari) ---
function mpGpsAvvia(){
  if (!GEO || MP.gpsId != null) return; MP.gpsErr = ""; MP.gpsPrimo = true; $("mpGps").classList.add("on");
  MP.gpsId = GEO.watchPosition(p=>{ const c = p.coords, gx = mpX(c.longitude), gy = mpY(c.latitude);
      MP.gps = {x:gx, y:gy, lat:c.latitude, acc:c.accuracy || 0, ag: MP.rete ? mpVicino(gx, gy, 1500) : null, t:p.timestamp}; mpGpsMoto(MP.gps, c.speed); mpMiniGps();
      MP.gpsErr = ""; if (MP.gpsPrimo) { MP.gpsPrimo = false; const V = MP.vista; if (V) { V.cx = gx; V.cy = gy; V.s = Math.max(V.s, 0.02); } }
      mpGpsTesto(); mpRidisegna(); },
    e=>{ MP.gpsErr = e.code === 1 ? "Posizione non permessa." : e.code === 3 ? "Segnale GPS assente: la posizione riprende da sola appena torna." : "Posizione non disponibile: il GPS del telefono è spento?"; MP.gps = null; MP.tisoR = null; if (e.code === 1) mpGpsFerma(); mpGpsTesto(); mpRidisegna(); mpMiniGps(); }, /* (22/12) senza segnale resta accesa e riprende da sola; intanto vale la stima dagli orari */
    {enableHighAccuracy:true, maximumAge:10000, timeout:30000});
}
function mpGpsFerma(){ if (MP.gpsId != null) { try { GEO.clearWatch(MP.gpsId); } catch(e) {} } MP.gpsId = null; if (MP.gps) { MP.gps1 = {x:MP.gps.x, y:MP.gps.y, lat:MP.gps.lat, acc:MP.gps.acc, t:MP.gps.t}; MP.gps = null; } const b = $("mpGps"); if (b) b.classList.remove("on"); }
/* (22/12, Cesare) ti stai muovendo? Con la velocità del telefono se c'è, altrimenti da quanto si sposta il punto (fermo = meno di 10 m in 15 secondi) */
function mpGpsMoto(g, v){ const t = frOraVera(), r = MP.gpsR; if (typeof v === "number" && isFinite(v)) { MP.gpsMov = v > 0.6; MP.gpsR = {x:g.x, y:g.y, t}; return; }
  if (!r) { MP.gpsR = {x:g.x, y:g.y, t}; return; } const d = Math.hypot(g.x - r.x, g.y - r.y)*Math.cos(g.lat*Math.PI/180);
  if (d > Math.max(10, g.acc/2)) { MP.gpsMov = true; MP.gpsR = {x:g.x, y:g.y, t}; } else if (t - r.t > 15000) { MP.gpsMov = false; MP.gpsR = {x:g.x, y:g.y, t}; } }
/* (22/12, Cesare) In Simulazione la posizione finta si legge una volta quando premi Avanti (o Inizia, Termina, Fuori programma), e di continuo se la accendi.
   Altrimenti la posizione si stima dagli orari: lungo il percorso della tratta in corso, secondo il tempo passato. Niente viene salvato, tranne il nome della località quando mancava. */
function mpLungo(pts, f){ let tot = 0; const L = []; for (let i = 2; i < pts.length; i += 2) { const d = Math.hypot(pts[i] - pts[i-2], pts[i+1] - pts[i-1]); L.push(d); tot += d; } let q = Math.max(0, Math.min(1, f))*tot;
  for (let k = 0; k < L.length; k++) { if (q <= L[k] || k === L.length - 1) { const u = L[k] ? Math.min(1, q/L[k]) : 0; return {x:pts[2*k] + (pts[2*k+2] - pts[2*k])*u, y:pts[2*k+1] + (pts[2*k+3] - pts[2*k+1])*u}; } q -= L[k]; } return {x:pts[0], y:pts[1]}; }
function mpPosStima(k){ if (!MP.rete || !k || mpFonte(k).f !== "s") return null; const seq = mpSeqDi(k), ora = new Date(); let i = seq.findIndex(a=>a.stato === "corso"), p = null; const pt = (n, r) => { const s = n ? mpRisolvi(n, r) || (mpTrova(n) || {}).s : null; return s ? {x:s.x, y:s.y} : null; };
  if (i >= 0) { const a = seq[i], t = (MP.turno === k && !$("vR").hidden && MP.tratte && MP.tratte.length ? MP.tratte : mpTratte(k)).find(t=>t.a.u === a.u);
    if (t && t.pts) { const st = stima(a, ora), fatto = st ? st.el - (a.fermo || 0) - (a.fermoDa ? (ora - D(a.fermoDa))/60000 : 0) : 0; if (!st || st.rem == null) return null; p = mpLungo(t.pts, fatto + st.rem > 0 ? fatto/(fatto + st.rem) : 0); } else p = pt(a.da, a.daRif); }
  else { for (i = seq.length - 1; i >= 0 && seq[i].stato !== "fatta"; i--); if (i < 0 || !seq.some(a=>a.stato === "prog")) return null; p = pt(seq[i].a, seq[i].aRif); }
  return p ? {...p, lat:mpLat(p.y), acc:0, ag:null, t:Date.now(), f:"stima"} : null; }
function mpPosOra(){ if (MP.gps) return MP.gps; if (!MP.turno) return null; const g = MP.gps1, e = g ? Date.now() - g.t : -1; if (g && e >= 0 && e < 120000) return {...g, f:"letta"}; return mpPosStima(MP.turno); }
function dopoPasso(finita, nuova){ mpGpsUna(finita, nuova); try { waAuto(finita, nuova); } catch(e) { console.warn(e); } } /* finita, nuova = attività chiusa e attività partita (u) */
function mpGpsUna(finita, nuova){ const d = S && S.data; if (!GEO || !d || Math.abs(new Date(dataDi(d) + "T12:00:00") - new Date()) > 2*864e5) return;
  try { GEO.getCurrentPosition(p=>{ const c = p.coords; MP.gps1 = {x:mpX(c.longitude), y:mpY(c.latitude), lat:c.latitude, acc:c.accuracy || 0, t:Date.now()}; mpMiniGps(); mpCarica().then(()=>mpGpsLuogo(d, finita, nuova)).catch(()=>{}); }, ()=>{}, {enableHighAccuracy:true, maximumAge:60000, timeout:30000}); } catch(e) {} }
/* dove la località mancava la mette la posizione: arrivo dell'attività appena finita, partenza di quella nuova */
function mpGpsLuogo(d, fu, nu){ const g = MP.gps1; if (!S || S.data !== d || !g || g.acc > 1500) return; const s = mpLocPref(g.x, g.y); if (!s || Math.hypot(s.x - g.x, s.y - g.y)*Math.cos(g.lat*Math.PI/180) > 2500) return; let n = 0;
  const k = S.seq.findIndex(a=>a.u === fu), f = S.seq[k], b = S.seq.find(a=>a.u === nu); if (f && f.stato === "fatta" && siMuove(f.tipo) && !f.a) { const v = luogoDopo(f); mettiLuogo(f, "a", s.nome); propagaLuogo(k, v); n++; }
  if (b && !b.da) { mettiLuogo(b, "da", s.nome); if (!siMuove(b.tipo) && !b.a) mettiLuogo(b, "a", s.nome); n++; } if (n) { salva(); renderTutto(); msg("Località presa dalla posizione: " + s.nome + "."); } }
function mpGpsTesto(){ const el = $("mpPos"); if (!el) return; const g = mpPosOra();
  if (MP.gpsErr && !g) { el.className = "mpPos poco"; el.textContent = MP.gpsErr; el.hidden = false; return; }
  if (!g || !MP.rete || (!g.f && MP.gpsId == null)) { el.hidden = true; return; } el.hidden = false; el.className = MP.gpsErr ? "mpPos poco" : "mpPos";
  const R = MP.rete; let vic = null, dv = Infinity; for (const s of R.S) { const d = Math.hypot(s.x - g.x, s.y - g.y); if (d < dv) { dv = d; vic = s; } }
  const m = dv * Math.cos(g.lat*Math.PI/180), dist = m < 1000 ? Math.round(m/10)*10 + " m" : mpKm(m/1000);
  el.textContent = g.f === "stima" ? (MP.gpsErr ? MP.gpsErr + " " : "") + "Posizione stimata dagli orari: " + dist + " da " + vic.nome : (g.f === "letta" ? "Letta alle " + hm(new Date(g.t)) + ": " : g.ag ? "Sulla linea, " : "Lontano dai binari, ") + dist + " da " + vic.nome + (g.acc > 100 ? " (precisione " + Math.round(g.acc) + " m)" : ""); }
document.addEventListener("visibilitychange", ()=>{ if (document.hidden) mpGpsFerma(); });
window.addEventListener("hashchange", ()=>{ if (!["#mappa", "#turno", ""].includes(location.hash)) mpGpsFerma(); }); /* (22/12, Cesare) acceso nella Mappa resta acceso nel Turno: il puntino si vede nella mappa piccola */

// --- pagina ---
// (19/12, Cesare) SCHEDA MAPPA = VISTA D'INSIEME: periodo Giorno / Settimana / Mese. Settimana e mese mostrano tutte le linee fatte,
// più spesse dove si passa più spesso; sotto i km del periodo e le 3 tratte più frequenti con la media reale; l'elenco delle tratte
// (con Disegna) solo nel Giorno; le località incerte o non trovate raccolte in un'unica riga "N località da controllare".
MP.per = "g";
function mpGiorniPer(g){ const d0 = new Date(dataDi(g) + "T12:00");
  if (MP.per === "g") return [g];
  if (MP.per === "m") return mpGiorniMese(dataDi(g).slice(0, 7));
  const lun = new Date(d0); lun.setDate(d0.getDate() - (d0.getDay() + 6) % 7); const ks = [];
  for (let i = 0; i < 7; i++) { const d = new Date(lun); d.setDate(lun.getDate() + i); const k = kDi(d); ks.push(k); if (giornoInfo(id2(k))) ks.push(id2(k)); } return ks; }
function mpTitoloPer(g){ const d0 = new Date(dataDi(g) + "T12:00");
  if (MP.per === "g") return dataIt(g);
  if (MP.per === "m") return MESI[d0.getMonth()] + " " + d0.getFullYear();
  const lun = new Date(d0); lun.setDate(d0.getDate() - (d0.getDay() + 6) % 7); const dom = new Date(lun); dom.setDate(lun.getDate() + 6);
  return "Settimana " + lun.getDate() + (lun.getMonth() !== dom.getMonth() ? " " + MESI[lun.getMonth()].slice(0, 3) : "") + " - " + dom.getDate() + " " + MESI[dom.getMonth()].slice(0, 3); }
function mpSposta(dir){ if (MP.dis) mpDisChiudi(); const d = new Date(dataDi(MP.giorno) + "T12:00");
  if (MP.per === "g") d.setDate(d.getDate() + dir); else if (MP.per === "s") d.setDate(d.getDate() + 7*dir); else { d.setDate(1); d.setMonth(d.getMonth() + dir); }
  MP.giorno = kDi(d); MP.vista = null; renderMappa(); }
function mpRaccogli(ks){ // tratte del periodo, km per gruppo, località da controllare, tratte ripetute, segmenti con passaggi
  const R = {T:[], tot:{treno:0, scorta:0, vettura:0, auto:0}, ctl:new Map(), rip:new Map(), seg:new Map(), segMax:1};
  for (const k of ks) for (const t of (MP.per === "g" ? MP.tratte : mpTratte(k))) { if (t.vuota) continue; R.T.push(t); if (t.km != null && t.g in R.tot) R.tot[t.g] += t.km;
    [[t.da, t.A], ...(t.a.via || []).map((v, j)=>[v, t.V && t.V[j]]), [t.al, t.B]].forEach(([tx, m])=>{ if (tx && (!m || !m.certo)) R.ctl.set(mpNorm(tx), {tx, m}); });
    if (!t.pts) continue;
    const ch = t.g + "|" + [t.A.s.nome, ...(t.V || []).filter(Boolean).map(v=>v.s.nome), t.B.s.nome].join(">"), r = R.rip.get(ch) || {n:0, t}; r.n++; R.rip.set(ch, r);
    for (let i = 2; i < t.pts.length; i += 2) { const a = [Math.round(t.pts[i-2]), Math.round(t.pts[i-1])], b = [Math.round(t.pts[i]), Math.round(t.pts[i+1])], [p, q] = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a, b] : [b, a];
      const c = p.join(",") + ";" + q.join(","); let sg = R.seg.get(c); if (!sg) { sg = {p, q, n:0, g:t.g, retta:t.retta}; R.seg.set(c, sg); } sg.n++; if (t.g === "treno") { sg.g = "treno"; sg.retta = false; } if (sg.n > R.segMax) R.segMax = sg.n; } }
  return R; }
function renderMappa(){
  // (20/12, Cesare) la scheda Mappa è la mappa generale, senza turni; la mappa di un turno si apre dal Turno (MP.turno)
  const tu = MP.turno || null, g = tu || MP.giorno || (MP.giorno = S && S.data || oggi()); if (tu) MP.giorno = tu;
  if (location.hash === "#mappa") $("h1").textContent = tu ? "Mappa turno" : "Mappa";
  $("mpGg").textContent = tu ? mpTitoloPer(dataDi(tu)) + (nTurno(tu) === 2 ? " (2° turno)" : "") : "";
  for (const id of ["mpD", "mpRiT", "mpMese", "mpTrB"]) $(id).hidden = !tu; if (!tu) { $("mpTopB").hidden = true; $("mpCtl").hidden = true; $("mpCtlL").hidden = true; }
  MP.ultC = null; // le date di conoscenza linea si rifanno coi turni di adesso
  if (!MP.rete) { $("mpSt").hidden = false; $("mpSt").textContent = MP.err || "Carico la mappa…"; mpCarica().then(()=>{ MP.vista = null; renderMappa(); }).catch(()=>{ $("mpSt").textContent = MP.err; }); return; }
  $("mpSt").hidden = true;
  mpTempiAggiorna(); MP.tisoR = null;
  MP.tratte = tu ? mpTratte(tu) : []; const T = MP.tratte; mpColori(T); mpVicine(T);
  if (!tu) { MP.P = null; MP.ctlN = 0; $("mpFonte").textContent = "Dati " + MP.rete.fonte + " · aggiornati al " + dataIt(MP.rete.data).replace(/^\S+ /, "") + (MP.raggio && MP.base ? " · rete caricata fino a " + MP.raggio + " km di binario da " + MP.base.nome : "") + " · la posizione sulla mappa è stimata dagli orari: il GPS qui non si usa.";
    if (!MP.vista) { MP.vista = null; mpRidisegna(); } mpOpzioni(); mpGpsTesto(); mpInfo(); mpRidisegna(); return; }
  const P = mpRaccogli([tu]); MP.P = P;
  if (!MP.vista) { requestAnimationFrame(()=>{ const b = mpBoxTratte(MP.tratte); if (b) mpCentra(b, 0.05); else { MP.vista = null; mpRidisegna(); } }); }
  // km del periodo
  const [yy, mm] = dataDi(g).split("-").map(Number);
  $("mpRiT").textContent = MP.per === "g" ? "Km del giorno" : MP.per === "s" ? "Km della settimana" : "Km di " + MESI[mm-1] + " " + yy;
  const mk = $("mpMese"); mk.textContent = "";
  for (const [k, n] of [["treno", "Condotta"], ["scorta", "Scorta"], ["vettura", "Vettura"], ["auto", "Auto"]].filter(([k])=>k === "treno" || P.tot[k] > 0)) { const d = document.createElement("div"); const b = document.createElement("b"); b.textContent = mpKm(P.tot[k]); const s = document.createElement("small"); s.textContent = n + (k === "auto" ? " (in linea d'aria)" : ""); d.append(b, s); mk.append(d); }
  // tratte più frequenti (settimana e mese)
  const top = [...P.rip.values()].sort((a, b)=>b.n - a.n || b.t.km - a.t.km).slice(0, 3), tl = $("mpTop"); tl.textContent = ""; $("mpTopB").hidden = MP.per === "g" || !top.length;
  for (const {n, t} of top) { const r = document.createElement("div"); r.className = "mpR"; const i = document.createElement("i"); i.style.background = "var(" + MP_GR[t.g] + ")"; if (t.retta) i.className = "tr";
    const tx = document.createElement("div"), b = document.createElement("b"); b.textContent = [t.A.s.nome, ...(t.V || []).filter(Boolean).map(v=>v.s.nome), t.B.s.nome].join(" → ");
    const sm = document.createElement("small"); let v = null; if (t.g !== "auto") try { v = mpVelStorico(t.a); } catch(e) {}
    sm.textContent = n + (n === 1 ? " volta" : " volte") + " · " + (v ? "media reale " + Math.round(v.v) + " km/h su " + v.n + (v.n === 1 ? " viaggio" : " viaggi") : "media reale non ancora disponibile");
    tx.append(b, sm); const km = document.createElement("span"); km.className = "mpKm"; km.textContent = mpKm(t.km); r.append(i, tx, km); tl.append(r); }
  // elenco delle tratte: solo nel giorno
  $("mpTrB").hidden = MP.per !== "g"; const L = $("mpTr"); L.textContent = "";
  if (MP.per === "g") {
    if (!T.length) { const p = document.createElement("p"); p.className = "hint"; p.textContent = giornoInfo(g) ? "In questo turno non ci sono tratte da una località a un'altra (treno, scorta, vettura, auto, manovre e camminamenti sulla mappa)." : "Nessun turno in questo giorno."; L.append(p); }
    for (const t of T) { const r = document.createElement("div"); r.className = "mpR";
      const i = document.createElement("i"); i.style.background = mpCss(t.col || MP_GR[t.g]); if (t.retta) i.className = "tr";
      const tx = document.createElement("div"); const n = document.createElement("b"); n.textContent = t.a.tipo + (t.a.treno ? " " + t.a.treno : "") + (t.ist ? " · " + t.ist : t.a.std ? " · cambiato da " + t.a.std : "");
      const sm = document.createElement("small");
      if (t.vuota) sm.append("Località non scritte"); else { sm.append(mpLuogo(t.da, t.A)); for (let j = 0; j < (t.a.via || []).length; j++) sm.append(" → ", mpLuogo(t.a.via[j], t.V[j])); sm.append(" → ", mpLuogo(t.al, t.B)); }
      const dz = document.createElement("button"); dz.type = "button"; dz.className = "mpDz"; dz.textContent = t.vuota ? "Disegna sulla mappa" : "Ridisegna sulla mappa"; dz.addEventListener("click", ()=>mpDisInizia(t));
      { const o = pvDiTratta(t); if (o) pvMetti(n, o, n.textContent); } tx.append(n, sm); if (mpLinU && mpLinU === t.a.u && t.a.stato === "prog") { const av = document.createElement("p"); av.className = "mpLinA"; av.setAttribute("role", "alert"); av.textContent = "Non è partito: tocca la linea che percorri."; tx.append(av); if (mpLinVai) { mpLinVai = false; setTimeout(()=>r.scrollIntoView({block:"center"}), 60); } } { const ld = mpLineeTratta(t); if (ld) tx.append(ld); } if (typeof icPronto !== "undefined" && icPronto) itRiga(t, tx); if (crOk() && t.pts && !t.retta && ["treno", "scorta", "vettura"].includes(t.g)) { const gg = MP.giorno; lvTasto({id:gg + "#" + t.idx, mappa:true, nome:t.a.tipo + (t.a.treno ? " " + t.a.treno : ""), da:t.A.s.nome, a:t.B.s.nome, quanti:()=>t.km, vale(){ return MP.turno === gg && !MP.dis && (MP.tratte || []).some(q=>q.idx === t.idx && q.pts && lvFirma(q.pts) === this.f); }}, ()=>t.pts, b=>sm.after(b)); } tx.append(dz);
      if (t.g !== "auto" && t.g !== "cam" && (t.noRete || t.a.aria)) { const ar = document.createElement("button"); ar.type = "button"; ar.className = "mpDz"; ar.textContent = t.a.aria ? "Segui i binari" : "Nessun percorso sui binari: vai in linea d'aria";
        ar.addEventListener("click", ()=>{ const v = !t.a.aria; mpAttAgg(MP.giorno, t.idx, o=>{ if (v) o.aria = true; else delete o.aria; }); MP.perc.clear(); renderMappa(); }); tx.append(ar); }
      const km = document.createElement("span"); km.className = "mpKm"; km.textContent = t.km != null ? mpKm(t.km) : t.noRete ? "fuori rete" : "–";
      r.append(i, tx, km); L.append(r); } }
  // località da controllare, in un'unica riga
  const ctl = [...P.ctl.values()], cb = $("mpCtl"), cl = $("mpCtlL"); cb.hidden = !ctl.length; cl.textContent = "";
  if (!ctl.length) { cl.hidden = true; cb.setAttribute("aria-expanded", "false"); }
  cb.textContent = ctl.length + (ctl.length === 1 ? " località da controllare" : " località da controllare");
  for (const {tx, m} of ctl) { const r = document.createElement("div"); r.className = "mpCtlR"; const b = document.createElement("button"); b.type = "button"; b.className = "lk"; b.textContent = tx; b.addEventListener("click", ()=>mpScegli(tx));
    const sm = document.createElement("small"); sm.textContent = m ? "presa come " + m.s.nome + ": tocca per confermare o correggere" : "non trovata sulla mappa" + (MP.raggio ? " (forse oltre i " + MP.raggio + " km di binario dalla base)" : "") + ": tocca per sceglierla"; r.append(b, sm); cl.append(r); }
  $("mpFonte").textContent = "Dati " + MP.rete.fonte + " · aggiornati al " + dataIt(MP.rete.data).replace(/^\S+ /, "") + (MP.raggio && MP.base ? " · rete caricata fino a " + MP.raggio + " km di binario da " + MP.base.nome : "") + " · la posizione sulla mappa è stimata dagli orari: il GPS qui non si usa.";
  mpOpzioni(); mpGpsTesto(); mpInfo(); mpRidisegna();
}

/* maniglie del percorso: trascini un passaggio su un'altra stazione, lo tieni premuto per toglierlo */
function mpEdManiglia(sx, sy){ const D = MP.dis, V = MP.vista, cv = $("mpCv"), W = cv.clientWidth, H = cv.clientHeight, P = D.punti; let b = -1, bd = 20;
  P.forEach((s, i)=>{ if (D.linea && (i === 0 || i === P.length - 1)) return; const d = Math.hypot((s.x - V.cx)*V.s + W/2 - sx, H/2 - (s.y - V.cy)*V.s - sy); if (d < bd) { bd = d; b = i; } }); return b; }
function mpEdTogli(i){ const D = MP.dis; if (!D || i < 0 || i >= D.punti.length) return; if (D.linea && (i === 0 || i === D.punti.length - 1)) return; mpEdPush(); const s = D.punti.splice(i, 1)[0]; D.agg = (D.agg || []).filter(x=>x !== s); D.drag = null; try { navigator.vibrate && navigator.vibrate(30); } catch(e) {} mpDisCalcola(); }
function mpEdMolla(i, sx, sy){ const D = MP.dis, V = MP.vista, cv = $("mpCv"), W = cv.clientWidth, H = cv.clientHeight, wx = V.cx + (sx - W/2)/V.s, wy = V.cy - (sy - H/2)/V.s; D.drag = null;
  let b = null, bd = 30/V.s; for (const s of MP.rete.S) { const d = Math.hypot(s.x - wx, s.y - wy); if (d < bd) { bd = d; b = s; } }
  if (!b || D.punti.includes(b)) { if (!b) msg("Lascia il passaggio su una stazione o su un punto."); mpRidisegna(); return; }
  mpEdPush(); const v = D.punti[i]; D.punti[i] = b; if (D.agg) { const j = D.agg.indexOf(v); if (j >= 0) D.agg[j] = b; else D.agg.push(b); } mpDisCalcola(); }

/* (21/12, Cesare) BINARI AGGIUNTI dall'editor della mappa (turno.mappa.imp.binari, formato in DATI.md): disegnati tratteggiati in giallo e usati dai percorsi.
   Gli estremi si collegano al binario più vicino entro 300 m: quel binario resta com'è, si aggiungono i suoi due pezzi fino al punto di contatto. I dati OSM non cambiano. */
function mpBinariGrafo(NX, NY, P, E, adj, gr, G){ const B = (mpImp().binari || []).filter(b=>b && b.id && Array.isArray(b.pts) && b.pts.length >= 2); if (!B.length) return null;
  const nx = Array.from(NX), ny = Array.from(NY), pp = [], base = P.length/2, nuovi = [], cl = y => Math.cos(mpLat(y)*Math.PI/180);
  const lun = a => { let m = 0; for (let i = 2; i < a.length; i += 2) m += Math.hypot(a[i] - a[i-2], a[i+1] - a[i-1]) * cl((a[i+1] + a[i-1])/2); return m; };
  const pt = (e, h) => e.pts ? [e.pts[2*h], e.pts[2*h+1]] : [P[2*(e.o+h)], P[2*(e.o+h)+1]];
  const nodo = (x, y) => { nx.push(x); ny.push(y); adj.push([]); return nx.length - 1; };
  const arco = (n1, n2, pts, cls, f, bid) => { const len = lun(pts), o = base + pp.length/2; for (const v of pts) pp.push(v);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i+1]); y1 = Math.max(y1, pts[i+1]); }
    const e = {n1, n2, cls, len, o, n:pts.length/2, x0, y0, x1, y1, i:E.length, w:Math.max(1, len*(f || 1)), pts, bid}; E.push(e); nuovi.push(e); adj[n1].push(e.i); adj[n2].push(e.i); return e; };
  const vicino = (x, y, bid) => { const lim = 300/cl(y); let b = null, bd = lim; const cx = Math.floor(x/G), cy = Math.floor(y/G), r = Math.ceil(lim/G), cand = new Set(nuovi);
    for (let i = cx - r; i <= cx + r; i++) for (let j = cy - r; j <= cy + r; j++) for (const ei of gr.get(i + "," + j) || []) cand.add(E[ei]);
    for (const e of cand) { if ((e.cls & 256) || (bid && e.bid === bid)) continue;
      for (let h = 0; h < e.n - 1; h++) { const [ax, ay] = pt(e, h), [bx, by] = pt(e, h + 1), dx = bx - ax, dy = by - ay, l2 = dx*dx + dy*dy, u = l2 ? Math.max(0, Math.min(1, ((x - ax)*dx + (y - ay)*dy)/l2)) : 0, px = ax + u*dx, py = ay + u*dy, d = Math.hypot(px - x, py - y);
        if (d < bd) { bd = d; b = {e, h, x:px, y:py, d}; } } }
    return b; };
  const aggancia = (n, x, y, bid) => { const v = vicino(x, y, bid); if (!v) return; let m = n; const e = v.e, f = e.len ? e.w/e.len : 1;
    if (v.d > 0.5) { m = nodo(v.x, v.y); arco(n, m, [x, y, v.x, v.y], 512, 1, bid); }
    const A = [], Bq = [v.x, v.y]; for (let h = 0; h <= v.h; h++) A.push(...pt(e, h)); A.push(v.x, v.y); for (let h = v.h + 1; h < e.n; h++) Bq.push(...pt(e, h));
    arco(e.n1, m, A, e.cls | 256, f); arco(m, e.n2, Bq, e.cls | 256, f); };
  for (const b of B) { const pts = []; for (const q of b.pts) if (Array.isArray(q) && q.length >= 2 && isFinite(q[0]) && isFinite(q[1])) pts.push(mpX(+q[1]), mpY(+q[0])); if (pts.length < 4) continue;
    const L = pts.length, n1 = nodo(pts[0], pts[1]), n2 = nodo(pts[L-2], pts[L-1]);
    aggancia(n1, pts[0], pts[1], b.id); aggancia(n2, pts[L-2], pts[L-1], b.id); arco(n1, n2, pts, 512 | (b.el ? 8 : 0), 1, b.id); }
  if (!nuovi.length) return null;
  const P2 = new Float64Array(P.length + pp.length); P2.set(P); P2.set(pp, P.length);
  for (const e of nuovi) { delete e.pts; for (let cx = Math.floor(e.x0/G); cx <= Math.floor(e.x1/G); cx++) for (let cy = Math.floor(e.y0/G); cy <= Math.floor(e.y1/G); cy++) { const c = cx + "," + cy; (gr.get(c) || gr.set(c, []).get(c)).push(e.i); } }
  return {NX:Float64Array.from(nx), NY:Float64Array.from(ny), P:P2}; }
/* rete di nuovo con i punti e i binari di adesso, senza ricaricare i riquadri */
function mpRiprepara(){ if (!MP.prepArgs) return; const [R, C] = MP.prepArgs, bn = MP.base && MP.base.nome; mpPrepara(R, C); MP.perc.clear(); MP.linP = null; MP.kP = null;
  MP.base = bn ? MP.rete.S.find(s=>s.nome === bn) || null : null; MP.pref = new Set(mpImp().pref); try { mpPoiTutte(); } catch(e) {} }
function mpBinVicino(wx, wy, tol){ const R = MP.rete; let b = null, bd = tol;
  for (const e of R.E) { if (!(e.cls & 512) || (e.cls & 256) || !e.bid || e.x1 < wx - tol || e.x0 > wx + tol || e.y1 < wy - tol || e.y0 > wy + tol) continue;
    for (let h = 1; h < e.n; h++) { const a = e.o + h - 1, ax = R.P[2*a], ay = R.P[2*a+1], dx = R.P[2*a+2] - ax, dy = R.P[2*a+3] - ay, l2 = dx*dx + dy*dy, u = l2 ? Math.max(0, Math.min(1, ((wx - ax)*dx + (wy - ay)*dy)/l2)) : 0, d = Math.hypot(ax + u*dx - wx, ay + u*dy - wy); if (d < bd) { bd = d; b = e; } } }
  return b; }
const mpBinLun = b => { let m = 0; for (let i = 1; i < b.pts.length; i++) { const p = b.pts[i-1], q = b.pts[i]; m += Math.hypot(mpX(q[1]) - mpX(p[1]), mpY(q[0]) - mpY(p[0])) * Math.cos((p[0] + q[0])/2*Math.PI/180); } return m; };
const mpMetri = m => m < 1000 ? Math.round(m) + " m" : mpKm(m/1000);

/* EDITOR DELLA MAPPA (Impostazioni › Mappa): l'unico posto dove si aggiungono punti e binari. Ogni cambio si salva subito; Annulla e Ripeti tornano indietro e avanti. */
function mpEdDaSet(){ if (cuNo()) return; // (25/12, Cesare) dalle Impostazioni: come per il disegno delle linee, prima si salvano, poi si apre la mappa
  salvaSet(); if ($("dSet").open) return; // errori nelle impostazioni: restano aperte
  if (MP.dis) mpDisChiudi(); MP.turno = null; MP.vista = null; if (location.hash === "#mappa") renderMappa(); else location.hash = "mappa"; mpCarica().then(()=>setTimeout(mpEdApri, 60)).catch(()=>{}); }
function mpEdApri(){ if (MP.turno || cuNo()) return; mpCarica().then(()=>{ MP.dis = {ed:true, nome:"Modifica mappa", punti:[], agg:[], perc:null, tool:"sel", bin:[], st:[], rs:[]};
    MP.sel = null; MP.selL = null; MP.selB = null; MP.poiNuovo = null; $("mpDbP").hidden = true; $("mpDb").hidden = false; mpOpzioni(); mpInfo(); mpDisTesto(); $("mpW").scrollIntoView({block:"center", behavior:"smooth"}); mpRidisegna(); }).catch(()=>{}); }
function mpEdImpPush(){ const D = MP.dis; if (!D || !D.ed) return; D.st.push(localStorage.getItem(MP_IMPK) || "null"); if (D.st.length > 40) D.st.shift(); D.rs = []; D.mod = true; }
function mpEdImpRipri(da, a){ const D = MP.dis; if (!(D[da] || []).length) return; D[a].push(localStorage.getItem(MP_IMPK) || "null"); const s = D[da].pop();
  try { const o = JSON.parse(s), fine = dbSicuro(()=>dbMappa(o || {})); if (!o) localStorage.removeItem(MP_IMPK); else localStorage.setItem(MP_IMPK, JSON.stringify(o)); if (fine) dbSicuro(fine); } catch(e) {}
  mpRiprepara(); MP.poiNuovo = null; MP.selB = null; MP.sel = null; D.bin = []; mpInfo(); mpDisTesto(); mpRidisegna(); }
function mpBinTocca(wx, wy){ const D = MP.dis, V = MP.vista, g = mpAggancia(wx, wy, 16/V.s); (D.bin || (D.bin = [])).push({x:g.x, y:g.y, k:g.k}); mpDisTesto(); mpRidisegna(); }
const mpBinValido = L => !!L && L.length >= 2 && !!L[0].k && !!L[L.length-1].k;
function mpBinTesto(D){ const L = D.bin || []; if (!L.length) return "Binario: tocca il primo estremo su un binario, una stazione o un punto (si aggancia da solo).";
  if (!L[0].k) return "Il primo estremo deve agganciarsi a un binario, a una stazione o a un punto: togli l'ultimo e riprova.";
  let m = 0; for (let i = 1; i < L.length; i++) m += Math.hypot(L[i].x - L[i-1].x, L[i].y - L[i-1].y) * Math.cos(mpLat((L[i].y + L[i-1].y)/2)*Math.PI/180);
  return "Binario" + (m ? " di " + mpMetri(m) : "") + ": tocca i punti del tracciato, l'ultimo su un binario, una stazione o un punto" + (mpBinValido(L) ? ", poi Salva il binario." : "."); }
function mpBinSalva(){ const D = MP.dis; if (!D || !mpBinValido(D.bin)) return; mpEdImpPush(); const o = mpImp();
  (o.binari || (o.binari = [])).push({id:fdId("b"), pts:D.bin.map(g=>{ const q = mpGeo(g.x, g.y); return [q.lat, q.lon]; })}); mpSalvaImpL(o); D.bin = []; mpRiprepara(); mpDisTesto(); mpRidisegna(); msg("Binario aggiunto: i percorsi lo usano già."); }
function mpInfoBin(el){ const o = mpImp(), b = (o.binari || []).find(b=>b.id === MP.selB); if (!b) { MP.selB = null; el.hidden = true; return; }
  el.hidden = false; el.textContent = ""; const t = document.createElement("b"); t.textContent = "Binario aggiunto"; const sm = document.createElement("small"); sm.textContent = mpMetri(mpBinLun(b)) + " · lo usano i percorsi"; el.append(t, sm);
  const lb = document.createElement("label"); lb.className = "mpPoiB"; const c = document.createElement("input"); c.type = "checkbox"; c.checked = !!b.el; lb.append(c, " Elettrificato"); el.append(lb);
  c.addEventListener("change", ()=>{ mpEdImpPush(); const o2 = mpImp(), b2 = (o2.binari || []).find(x=>x.id === b.id); if (!b2) return; if (c.checked) b2.el = true; else delete b2.el; mpSalvaImpL(o2); mpRiprepara(); mpRidisegna(); });
  const az = document.createElement("div"); az.className = "mpSelB"; const bx = document.createElement("button"); bx.type = "button"; bx.className = "sm"; bx.textContent = "Elimina il binario";
  bx.addEventListener("click", ()=>{ if (!doppio(bx, "Tocca ancora per eliminarlo")) return; mpEdImpPush(); const o2 = mpImp(); o2.binari = (o2.binari || []).filter(x=>x.id !== b.id); if (!o2.binari.length) delete o2.binari; mpSalvaImpL(o2); MP.selB = null; mpRiprepara(); mpInfo(); mpRidisegna(); msg("Binario eliminato."); });
  az.append(bx); el.append(az); }
function mpBinDisegna(x, X, Y, C){ const D = MP.dis; if (!D || !D.ed || !(D.bin || []).length) return; const L = D.bin; x.save(); x.strokeStyle = C.acc; x.lineWidth = 3; x.setLineDash([7, 5]); x.beginPath();
  L.forEach((p, i)=>{ if (i) x.lineTo(X(p.x), Y(p.y)); else x.moveTo(X(p.x), Y(p.y)); }); x.stroke(); x.setLineDash([]);
  L.forEach((p, i)=>{ x.beginPath(); x.arc(X(p.x), Y(p.y), i === 0 || i === L.length - 1 ? 7 : 5, 0, 7); if (p.k) { x.fillStyle = C.acc; x.fill(); } else { x.fillStyle = C.bg; x.fill(); x.lineWidth = 2.5; x.stroke(); } }); x.restore(); }


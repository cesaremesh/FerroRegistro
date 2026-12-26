// --- disegno ---
function mpVar(n){ return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
function mpAdatta(box, W, H, marg){ const [x0, y0, x1, y1] = box, s = Math.min((W - 2*marg)/Math.max(1, x1 - x0), (H - 2*marg)/Math.max(1, y1 - y0)); return {cx:(x0 + x1)/2, cy:(y0 + y1)/2, s}; }
// (25/12, Cesare) VERSO DI MARCIA: si deve capire subito. mpScosta = il pezzo i della tratta sullo schermo, spostato di lato se altre tratte passano sullo stesso binario (sempre lo stesso lato, qualunque sia il verso)
function mpScosta(t, i, X, Y, corsia){ const ax = X(t.pts[i-2]), ay = Y(t.pts[i-1]), bx = X(t.pts[i]), by = Y(t.pts[i+1]), L = (t.vic && t.vic[i/2 - 1]) || [t], sp = (L.indexOf(t) - (L.length - 1)/2) * corsia * ((t.vs && t.vs[i/2 - 1]) || 1), dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, ox = -dy/l*sp, oy = dx/l*sp;
  return [ax + ox, ay + oy, bx + ox, by + oy]; }
// frecce nel colore della tratta, a distanza regolare; fermi = pallini da lasciare liberi. Ritorna [indice, x, y, angolo] di ognuna
function mpFrecce(x, t, X, Y, W, H, corsia, passo, g, bg, fermi){ const n = t.pts.length/2, cum = new Float64Array(n), out = []; for (let i = 1; i < n; i++) cum[i] = cum[i-1] + Math.hypot(X(t.pts[2*i]) - X(t.pts[2*i-2]), Y(t.pts[2*i+1]) - Y(t.pts[2*i-1]));
  const tot = cum[n-1]; if (tot < 3*g) return out; const q = Math.max(1, Math.round(tot/passo)), st = tot/q;
  const pezzo = s => { let a = 1, b = n - 1; while (a < b) { const m = (a + b) >> 1; if (cum[m] < s) a = m + 1; else b = m; } return a; };
  const punto = s => { s = Math.max(0, Math.min(tot, s)); const i = pezzo(s), f = cum[i] > cum[i-1] ? (s - cum[i-1])/(cum[i] - cum[i-1]) : 0; return [X(t.pts[2*i-2] + (t.pts[2*i] - t.pts[2*i-2])*f), Y(t.pts[2*i-1] + (t.pts[2*i+1] - t.pts[2*i-1])*f), i, f]; };
  for (let j = 0; j < q; j++) { let s = (j + .5)*st; const i0 = pezzo(s), L = (t.vic && t.vic[i0-1]) || [t]; s += ((L.indexOf(t) + .5)/L.length - .5) * st * ((t.vs && t.vs[i0-1]) || 1); // tratte affiancate: frecce sfalsate, mai una accanto all'altra
    const [cx, cy, i, f] = punto(s); if (cx < -20 || cx > W + 20 || cy < -20 || cy > H + 20) continue;
    const [ax, ay, bx, by] = mpScosta(t, 2*i, X, Y, corsia), px = ax + (bx - ax)*f, py = ay + (by - ay)*f, p0 = punto(s - g), p1 = punto(s + g), dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    if (Math.hypot(dx, dy) < g*.6 || fermi.some(z=>Math.hypot(z[0] - px, z[1] - py) < g + 3)) continue; // dove il treno inverte, o sopra un pallino, niente freccia
    const an = Math.atan2(dy, dx); x.save(); x.translate(px, py); x.rotate(an); x.beginPath(); x.moveTo(g, 0); x.lineTo(-g*.8, g*.85); x.lineTo(-g*.35, 0); x.lineTo(-g*.8, -g*.85); x.closePath(); x.setLineDash([]); x.lineJoin = "round"; x.lineWidth = 3; x.strokeStyle = bg; x.stroke(); x.fillStyle = mpCol(t.col || MP_GR[t.g]); x.fill(); x.restore();
    out.push([t.idx, px, py, an]); }
  return out; }
function mpDisegna(){
  const cv = $("mpCv"); if (!cv || !MP.rete || $("vR").hidden) return; const R = MP.rete, dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W*dpr) || cv.height !== Math.round(H*dpr)) { cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr); }
  if (!MP.vista) { const b = pvVista() && pvBox(); MP.vista = b ? mpAdatta(b, W, H, 40) : mpAdatta(R.box, W, H, 8); }
  const V = MP.vista, x = cv.getContext("2d"), X = px => (px - V.cx)*V.s + W/2, Y = py => H/2 - (py - V.cy)*V.s;
  const wx0 = V.cx - W/2/V.s, wx1 = V.cx + W/2/V.s, wy0 = V.cy - H/2/V.s, wy1 = V.cy + H/2/V.s;
  const C = {bg:mpVar("--bg"), s1:mpVar("--s1"), s2:mpVar("--s2"), line:mpVar("--line"), ink:mpVar("--ink"), mut:mpVar("--mut"), acc:mpVar("--acc")};
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
  const anelli = (L, fill, stroke) => { x.beginPath(); for (const a of L) { for (let i = 0; i < a.length; i += 2) { const px = X(a[i]), py = Y(a[i+1]); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.closePath(); }
    if (fill) { x.fillStyle = fill; x.fill("evenodd"); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 1; x.stroke(); } };
  const metro = mpG("con") && !MP.dis, ed = MP.dis ? MP.edStr : null; /* (21/12, Cesare) vista metro della conoscenza linea; strati della mappa di modifica */
  if (MP.cont) { if (metro) x.globalAlpha = .5; anelli(MP.cont.terra, C.s1, C.line); anelli(MP.cont.laghi, C.bg, C.line); x.globalAlpha = 1; }
  if (mpG("iso") && !MP.iso && MP.isoDati) { const D = MP.isoDati; MP.iso = mpIsoGriglia(D.Rt, D.dn, D.rag); MP.isoDati = null; }
  if (mpG("iso") && MP.iso && !MP.dis && !metro) { const I = MP.iso; // raggio d'azione: una sola immagine già pronta, allargata alla vista
    x.save(); x.globalAlpha = .85; x.imageSmoothingEnabled = true; x.drawImage(I.cv, X(I.x0), Y(I.y1), I.w*I.cel*V.s, I.h*I.cel*V.s); x.restore(); x.globalAlpha = 1; }
  if (MP.turno && mpVis.tiso && !MP.dis) mpTisoDisegna(x, X, Y, C); // (20/12, Cesare) Mappa turno: raggio d'azione a tempo
  // linee: per classe (principali, secondarie, altre, scartamento ridotto), salta i punti più vicini di 1,5 px
  const zoom = V.s * 1000; // pixel per km
  // (19/12, Cesare) binari degli scali (+128): sottili, solo da vicino (da ~4 px per km)
  const tipi = [[e=>e.cls & 128, C.mut, 1, zoom > 4 ? null : "no"], [e=>(e.cls & 3) === 0 && !(e.cls & 132), C.ink, zoom > 2 ? 2 : 1.4, null], [e=>(e.cls & 3) === 1 && !(e.cls & 132), C.mut, zoom > 2 ? 1.6 : 1, null],
                [e=>(e.cls & 3) === 2 && !(e.cls & 132), C.mut, 1, zoom > 8 ? null : "skip"], [e=>(e.cls & 4) && !(e.cls & 128), C.mut, 1.2, [4, 3]]];
  for (const [f, col, lw, dash] of tipi) { if (dash === "skip" && zoom < 1.2 || dash === "no" || metro || (ed ? !ed.bin : mpVis.bin === false)) continue;
    x.beginPath();
    for (const e of R.E) { if (e.x1 < wx0 || e.x0 > wx1 || e.y1 < wy0 || e.y0 > wy1 || (e.cls & 832) || !f(e)) continue;
      let lx = X(R.P[2*e.o]), ly = Y(R.P[2*e.o+1]); x.moveTo(lx, ly);
      for (let h = 1; h < e.n; h++) { const a = e.o + h, px = X(R.P[2*a]), py = Y(R.P[2*a+1]); if (h < e.n - 1 && Math.abs(px - lx) + Math.abs(py - ly) < 1.5) continue; x.lineTo(px, py); lx = px; ly = py; } }
    x.strokeStyle = col; x.lineWidth = lw; x.setLineDash(Array.isArray(dash) ? dash : []); x.lineCap = "round"; x.lineJoin = "round"; x.stroke(); }
  x.setLineDash([]);
  if (!metro && (ed ? ed.bin : mpVis.bin !== false)) { /* (21/12, Cesare) binari aggiunti: tratteggiati in giallo */
    const via = sel => { x.beginPath(); for (const e of R.E) { if (!(e.cls & 512) || (e.cls & 256) || (sel && e.bid !== MP.selB) || e.x1 < wx0 || e.x0 > wx1 || e.y1 < wy0 || e.y0 > wy1) continue; for (let h = 0; h < e.n; h++) { const a = e.o + h, px = X(R.P[2*a]), py = Y(R.P[2*a+1]); if (h) x.lineTo(px, py); else x.moveTo(px, py); } } };
    x.lineCap = "round"; if (MP.selB) { via(true); x.strokeStyle = C.ink; x.lineWidth = 8; x.setLineDash([]); x.stroke(); } via(false); x.strokeStyle = C.acc; x.lineWidth = 2.5; x.setLineDash([7, 5]); x.stroke(); x.setLineDash([]); }
  // stazioni: punti da vicino, nomi quando c'è posto
  const etich = [], libero = (bx, by, bw, bh) => { for (const r of etich) if (bx < r[0] + r[2] && bx + bw > r[0] && by < r[1] + r[3] && by + bh > r[1]) return false; return true; };
  const fT = "600 13px " + mpVar("--f-tit");
  const scrivi = (s, col, forza, fnt, off) => { x.font = fnt || fT; const tw = x.measureText(s.nome).width, px = X(s.x) + (off || 6), py = Y(s.y) - 7;
    if (!forza && !libero(px - 2, py - 12, tw + 4, 16)) return false; etich.push([px - 2, py - 12, tw + 4, 16]);
    x.lineWidth = 3; x.strokeStyle = C.bg; x.strokeText(s.nome, px, py); x.fillStyle = col; x.fillText(s.nome, px, py); return true; };
  // (20/12, Cesare) raggio d'azione: i km scritti dove ogni binario incrocia un'isolinea, senza sovrapporsi (posto riservato qui, disegnati alla fine sopra a tutto)
  // (20/12, Cesare) la sede operativa resta sempre in primo piano: il suo nome ha il posto per primo, la casa si disegna per ultima
  let sedeE = null; if (MP.base) { const s = MP.base, hx = X(s.x), hy = Y(s.y); x.font = "600 16px " + mpVar("--f-tit"); const tw = x.measureText(s.nome).width; sedeE = [hx, hy, hx + 17, hy - 3]; etich.push([hx - 16, hy - 18, 33 + tw + 4, 24]); }
  const isoE = []; if (mpG("iso") && MP.iso && !MP.dis && !metro) { x.font = fT; let n = 0; etich.push([0, H - 44, 200, 44]); // la scala resta libera
    for (const c of MP.iso.cross) { if (c[0] < wx0 || c[0] > wx1 || c[1] < wy0 || c[1] > wy1) continue; const tx = c[2] + " km", tw = x.measureText(tx).width + 12, bx = X(c[0]) - tw/2, by = Y(c[1]) - 9;
      if (!libero(bx - 12, by - 10, tw + 24, 38)) continue; etich.push([bx - 12, by - 10, tw + 24, 38]); isoE.push([bx, by, tw, tx]); if (++n >= 60) break; } }
  // (20/12, Cesare) linee preferite (casella sulla Mappa), ognuna col suo colore: sotto i percorsi del turno. Toccandone una si vedono i suoi dati.
  const PVE = pvVista() ? pvDisegna(x, X, Y, W, H, C, libero, etich) : null, LP = !PVE && (mpG("lin") || mpG("con")) && !MP.dis ? mpLineeMappa() : [];
  const LWL = 6, segL = (g, larg, col) => { x.strokeStyle = col; x.lineWidth = larg; x.lineCap = "round";
    for (let i = 2; i < g.pts.length; i += 2) { const ax = X(g.pts[i-2]), ay = Y(g.pts[i-1]), bx = X(g.pts[i]), by = Y(g.pts[i+1]), L = (g.vic && g.vic[i/2 - 1]) || [g];
      const sp = (L.indexOf(g) - (L.length - 1)/2) * LWL, vv = (g.vs && g.vs[i/2 - 1]) || 1, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, ox = -dy/l*sp*vv, oy = dx/l*sp*vv;
      x.beginPath(); x.moveTo(ax + ox, ay + oy); x.lineTo(bx + ox, by + oy); x.stroke(); } };
  for (const g of LP) if (MP.selL && MP.selL.k === g.k) segL(g, LWL + 5, C.ink);
  if (mpG("con")) { const U = mpUltAuto(); for (const g of LP) { const c = mpConCol(mpUltGruppo(g, U)); if (c === "#000") segL(g, LWL + 2, C.mut); segL(g, LWL, c); } } // (20/12, Cesare) conoscenza linea: colore secondo l'ultima percorrenza
  else for (const g of LP) segL(g, LWL, mpColLinea(g));
  const DLE = dlPronto && dlAcceso() ? dlDisegna(x, X, Y, W, H, C, libero, etich) : null;
  const ICE = typeof icPronto !== "undefined" && icAcceso() ? icDisegna(x, X, Y, W, H, C, libero, etich) : null;
  const ITE = typeof icPronto !== "undefined" && itAcceso() ? itDisegna(x, X, Y, W, H, C, libero, etich) : null;
  if (MP.dis) mpEdAltri(x, X, Y, C);
  // (20/12, Cesare) instradamenti di manovra (pieni, tratteggiati se in linea d'aria) e camminamenti (puntini), ognuno con la sua casella
  for (const [kind, on] of [["manovre", mpVis.man], ["camminamenti", mpVis.cam], ["spostamenti", mpVis.spo]]) if (on && !MP.dis && !metro) for (const g of mpKTurno(kind)) {
    x.beginPath(); for (let i = 0; i < g.pts.length; i += 2) { const px = X(g.pts[i]), py = Y(g.pts[i+1]); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.lineCap = "round"; x.lineJoin = "round";
    if (MP.selL && MP.selL.k === g.k) { x.setLineDash([]); x.strokeStyle = C.ink; x.lineWidth = 9; x.stroke(); }
    x.strokeStyle = g.l.col || MP_KIND[kind].col; x.lineWidth = kind === "manovre" ? 4 : 3.5; x.setLineDash(kind === "camminamenti" ? [0.1, 7] : kind === "spostamenti" ? [10, 6] : g.aria ? [8, 5] : []); x.stroke(); x.setLineDash([]);
    if (kind === "spostamenti" && g.pts.length >= 4) { const n = g.pts.length/2, mx = X((g.pts[0] + g.pts[2*n - 2])/2), my = Y((g.pts[1] + g.pts[2*n - 1])/2); x.save(); x.beginPath(); x.arc(mx, my, 13, 0, 7); x.fillStyle = C.bg; x.fill(); x.lineWidth = 1.5; x.strokeStyle = g.l.col || MP_KIND[kind].col; x.stroke();
      x.translate(mx - 9, my - 9); x.scale(.75, .75); x.lineWidth = 2.2; x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = C.ink; x.stroke(mpPath((MP_MEZZO[g.l.mezzo] || MP_MEZZO.auto)[1])); x.restore(); } }
  // percorso del giorno
  const T = MP.tratte || [], fermi = new Set();
  // (19/12, Cesare) un colore per treno; dove più tratte passano sullo stesso binario le linee si affiancano
  const LW = 4, visibili = (MP.dis || MP.per !== "g" ? [] : T).filter(t=>t.pts);
  if (MP.per !== "g" && MP.P) { const P = MP.P, gr = new Map(); // più passaggi = linea più spessa (da 2 a 9 px)
    for (const sg of P.seg.values()) { const w = Math.round(2 + 7*Math.sqrt((sg.n - 1)/Math.max(1, P.segMax - 1))), ch = sg.g + "|" + w + "|" + (sg.retta ? 1 : 0); (gr.get(ch) || gr.set(ch, []).get(ch)).push(sg); }
    for (const [ch, L] of [...gr.entries()].sort((a, b)=>+a[0].split("|")[1] - +b[0].split("|")[1])) { const [gg, w, rt] = ch.split("|"); x.beginPath();
      for (const sg of L) { x.moveTo(X(sg.p[0]), Y(sg.p[1])); x.lineTo(X(sg.q[0]), Y(sg.q[1])); }
      x.strokeStyle = mpVar(MP_GR[gg]); x.lineWidth = +w; x.lineCap = "round"; x.lineJoin = "round"; x.setLineDash(rt === "1" ? [6, 5] : []); x.stroke(); }
    x.setLineDash([]); for (const t of T) if (t.pts) { fermi.add(t.A.s); fermi.add(t.B.s); } }
  visibili.forEach(t=>{ x.strokeStyle = mpCol(t.col || MP_GR[t.g]); x.lineWidth = LW; x.lineCap = "round"; x.setLineDash(t.retta ? [6, 5] : []);
    for (let i = 2; i < t.pts.length; i += 2) { const [ax, ay, bx, by] = mpScosta(t, i, X, Y, LW + 5); x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); }
    x.setLineDash([]); fermi.add(t.A.s); fermi.add(t.B.s); for (const v of t.V || []) if (v) fermi.add(v.s); });
  { const F = [...fermi].map(s=>[X(s.x), Y(s.y)]); cv._frecce = visibili.flatMap(t=>mpFrecce(x, t, X, Y, W, H, LW + 5, 84, 9, C.bg, F)); }
  if (MP.dis) { const D = MP.dis, pp = D.perc; // itinerario che si sta disegnando: giallo, punti numerati
    if (pp && pp.pts.length) { x.beginPath(); for (let i = 0; i < pp.pts.length; i += 2) { const px = X(pp.pts[i]), py = Y(pp.pts[i+1]); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.strokeStyle = C.acc; x.lineWidth = 5; x.setLineDash(D.retta ? [6, 5] : []); x.stroke(); x.setLineDash([]); }
    D.punti.forEach((s, i)=>{ x.beginPath(); x.arc(X(s.x), Y(s.y), 9, 0, 7); x.fillStyle = C.acc; x.fill(); x.fillStyle = C.bg; x.font = "700 13px " + mpVar("--f-tit"); x.textAlign = "center"; x.fillText(String(i + 1), X(s.x), Y(s.y) + 4.5); x.textAlign = "start"; });
    D.punti.forEach(s=>scrivi(s, C.acc, false, "600 16px " + mpVar("--f-tit")));
    if (D.tr && D.tr.length) { const er = mpVar("--err"); for (const s of D.tr) { x.beginPath(); x.arc(X(s.x), Y(s.y), 13, 0, 7); x.lineWidth = 3; x.strokeStyle = er; x.stroke(); } } }
  if (MP.dis) { mpEdDisegna(x, X, Y, C); mpBinDisegna(x, X, Y, C); }
  if (!(dlPronto && lvNuda())) for (const s of fermi) { x.beginPath(); x.arc(X(s.x), Y(s.y), 5, 0, 7); x.fillStyle = C.ink; x.fill(); x.lineWidth = 2; x.strokeStyle = C.bg; x.stroke(); }
  for (const s of fermi) scrivi(s, C.ink, false, "600 16px " + mpVar("--f-tit")); // nomi delle località del turno per primi (senza sovrapporsi)
  // (19/12, Cesare) località preferite: pallino blu; base operativa: casetta gialla. I loro nomi vengono subito dopo quelli del turno.
  const soloL = ICE !== null || (typeof icPronto !== "undefined" && icAcceso() && icStaz()) ? (icStaz() || null) : PVE && MP.pvM.staz.size ? MP.pvM.staz : LP.length ? (mpVis.lungo ? new Set([...LP.staz, ...LP.estr]) : LP.estr) : null; /* (21/12, Cesare) solo gli estremi, le altre con lo strato Località lungo le linee */ // (20/12, Cesare) con le linee preferite si vedono solo le località delle linee
  const nodi = metro ? mpNodiMetro(LP) : [], nodiS = new Set(nodi.map(n=>n.s).filter(Boolean)); /* (21/12, Cesare) dove le linee si uniscono o si separano */
  const blu = mpVar("--c-treno"), pref = R.S.filter(s=>MP.pref.has(s.nome) && s !== MP.base && !nodiS.has(s) && (!soloL || soloL.has(s)) && s.x >= wx0 && s.x <= wx1 && s.y >= wy0 && s.y <= wy1);
  for (const s of pref) { x.beginPath(); x.arc(X(s.x), Y(s.y), 6, 0, 7); x.fillStyle = blu; x.fill(); x.lineWidth = 2; x.strokeStyle = C.ink; x.stroke(); }
  for (const s of pref) if (!fermi.has(s)) scrivi(s, C.ink, false, "600 16px " + mpVar("--f-tit"));
  if (metro) { for (const n of nodi) mpCapsula(x, X(n.x), Y(n.y), n.ang, n.n, C); for (const n of nodi) if (n.s) scrivi({x:n.x, y:n.y, nome:n.s.nome}, C.ink, false, "600 16px " + mpVar("--f-tit"), 12); }
  if (MP.sel && !fermi.has(MP.sel)) { const s = MP.sel; x.beginPath(); x.arc(X(s.x), Y(s.y), 6, 0, 7); x.fillStyle = C.acc; x.fill(); if (s !== MP.base) scrivi(s, C.acc, true, "600 16px " + mpVar("--f-tit")); }
  // posizione: stimata dagli orari = cerchio vuoto; finta della Simulazione = punto giallo sulla linea più vicina
  const vis = (soloL ? [...soloL] : R.S).filter(s=>s.x >= wx0 && s.x <= wx1 && s.y >= wy0 && s.y <= wy1);
  // (19/12, Cesare) gli scali contano come le stazioni: quadratino invece del tondo, nome alle stesse distanze
  const scalo = s => s.t === 2 || s.t === 4, primo = s => s.t === 0 || scalo(s);
  const nuda = dlPronto && lvNuda(), punto = (s, r, col) => { if (nuda) return; x.fillStyle = col; x.beginPath(); if (scalo(s)) x.rect(X(s.x) - r, Y(s.y) - r, 2*r, 2*r); else x.arc(X(s.x), Y(s.y), r, 0, 7); x.fill(); };
  if ((ed ? ed.poi : mpVis.poi) && !metro) for (const s of R.S) if (s.poi && s !== MP.base && s.x >= wx0 && s.x <= wx1 && s.y >= wy0 && s.y <= wy1) { // punti aggiunti da te: pittogramma del tipo, sempre col nome
    const pc = mpPoiCol(s.t); mpPitto(x, X(s.x), Y(s.y), s.t, pc, C.bg); if (!fermi.has(s) && s !== MP.sel) scrivi(s.t === 9 && s.num != null && s.num !== "" ? {x:s.x, y:s.y, nome:"s.b." + s.num} : s, pc, false, null, 16); } // (20/12, Cesare) i segnali bassi si leggono "s.b.<numero>"
  mpMirino(x, X, Y, W, H, C); /* (21/12, Cesare) mirino con aggancio */
  if (MP.poiNuovo) { const px = X(MP.poiNuovo.x), py = Y(MP.poiNuovo.y); x.beginPath(); x.moveTo(px, py - 9); x.lineTo(px + 9, py); x.lineTo(px, py + 9); x.lineTo(px - 9, py); x.closePath(); x.fillStyle = C.acc; x.fill(); x.lineWidth = 2; x.strokeStyle = C.bg; x.stroke(); }
  if (metro || (ed ? !ed.staz : mpVis.staz === false)) {} else if (soloL) { for (const s of vis) punto(s, primo(s) ? 3 : 2.2, C.ink); const ord = vis.slice().sort((a, b)=>(primo(b) - primo(a)) || a.nome.length - b.nome.length);
    for (const s of ord) if (!fermi.has(s) && s !== MP.sel) scrivi(s, primo(s) ? C.ink : C.mut); }
  else if (zoom > 6) { for (const s of vis) punto(s, primo(s) ? 2.6 : 1.8, primo(s) ? C.ink : C.mut); }
  else if (zoom > 1.5) { for (const s of vis) if (primo(s)) punto(s, 1.8, C.ink); }
  if (zoom > 1.2 && !soloL && !metro && !(ed ? !ed.staz : mpVis.staz === false)) { const rango = s => scalo(s) ? 0 : s.t === 0 ? 1 : 2, ord = vis.slice().sort((a, b)=>rango(a) - rango(b) || a.nome.length - b.nome.length); let n = 0; // scali per primi: sono i posti dei turni merci
    for (const s of ord) { if (fermi.has(s) || s === MP.sel) continue; if (!primo(s) && zoom < 12) continue; if (scrivi(s, primo(s) ? C.ink : C.mut) && ++n > 160) break; } }
  if (sedeE) { const [hx, hy, px, py] = sedeE, nm = MP.base.nome; mpSede(x, hx, hy, C.acc, C.bg); x.font = "600 16px " + mpVar("--f-tit"); x.lineWidth = 3; x.strokeStyle = C.bg; x.strokeText(nm, px, py); x.fillStyle = C.acc; x.fillText(nm, px, py); }
  if (isoE.length) { const ca = mpVar("--c-acc"); x.font = fT; x.lineWidth = 1; x.textAlign = "center";
    for (const [bx, by, tw, tx] of isoE) { x.beginPath(); if (x.roundRect) x.roundRect(bx, by, tw, 18, 9); else x.rect(bx, by, tw, 18); x.fillStyle = C.bg; x.fill(); x.strokeStyle = ca; x.stroke(); x.fillStyle = ca; x.fillText(tx, bx + tw/2, by + 13.5); }
    x.textAlign = "start"; }
  { const g = MP.dis ? MP.gps : mpPosOra(); if (g && g.f === "stima") { x.beginPath(); x.arc(X(g.x), Y(g.y), 8, 0, 7); x.fillStyle = C.bg; x.fill(); x.lineWidth = 3; x.strokeStyle = C.acc; x.setLineDash([4, 3]); x.stroke(); x.setLineDash([]); } /* (22/12) vuoto e tratteggiato = stimata */
  else if (g) { const gx = X(g.ag ? g.ag.x : g.x), gy = Y(g.ag ? g.ag.y : g.y), rr = g.acc / Math.cos(g.lat*Math.PI/180) * V.s;
    if (rr > 8) { x.beginPath(); x.arc(X(g.x), Y(g.y), rr, 0, 7); x.fillStyle = "rgba(255,196,0,.12)"; x.fill(); }
    x.beginPath(); x.arc(gx, gy, 7, 0, 7); x.fillStyle = C.acc; x.fill(); x.lineWidth = 3; x.strokeStyle = C.bg; x.stroke(); } }
  if (ICE) icEtichette(x, ICE, C); if (ITE) { icScrivi(x, ITE, C.ink, C); if (ITE.fm) { x.font = "600 14px " + mpVar("--f-tit"); x.lineWidth = 4; x.strokeStyle = C.bg; x.strokeText(...ITE.fm); x.fillStyle = mpVar("--err"); x.fillText(...ITE.fm); } } if (PVE) pvEtichette(x, PVE, C); if (DLE) dlEtichette(x, DLE, C); if (dlPronto) dlPunto(x, X, Y, C);
  mpSegno(X, Y, W, H);
  if (MP.turno && !MP.dis) mpTurnoEtich(x, X, Y, C, fT); // (20/12, Cesare) orari, prestazioni, fine max
  // scala
  const km = [1, 2, 5, 10, 20, 50, 100, 200].find(k=>k*zoom/Math.cos(mpLat(V.cy)*Math.PI/180) > 60) || 200, lp = km*zoom/Math.cos(mpLat(V.cy)*Math.PI/180);
  x.strokeStyle = C.mut; x.lineWidth = 2; x.beginPath(); x.moveTo(12, H - 28); x.lineTo(12, H - 22); x.lineTo(12 + lp, H - 22); x.lineTo(12 + lp, H - 28); x.stroke();
  x.font = "400 13px " + mpVar("--f-txt"); x.lineWidth = 3; x.strokeStyle = C.bg; x.strokeText(km + " km", 18 + lp, H - 20); x.fillStyle = C.mut; x.fillText(km + " km", 18 + lp, H - 20);
}
/* (22/12, Cesare) SEGNALINO DELLA POSIZIONE in Mappa turno e in Simulazione: l'icona dell'attività in corso, la stessa degli elenchi, sopra il punto. Si anima solo quando ti muovi (mai con "riduci animazioni"). */
const MP_PASSI = '<circle cx="13" cy="4" r="1.8"/><path d="M12.5 7.5l-2 6"/><path class="sgG" d="M10.5 13.5l3 3 1 4.5"/><path class="sgH" d="M10.5 13.5l-2.5 7"/><path class="sgK" d="M11.5 9l-3.5 2-1 3"/><path class="sgL" d="M12.5 8.5l2.5 3 3 1"/>';
function mpSegnoSvg(a, mz){ const g = gruppo(a.tipo), div = document.createElement("div"); if (a.tipo === "Camminamento") return SVG(MP_PASSI);
  div.innerHTML = mz ? mpMezzoSvg(mz) : iconaDi(a); const v = div.querySelector("svg"); if (!v) return ""; const NS = "http://www.w3.org/2000/svg", bin = [...v.querySelectorAll("path")].find(p=>/^M\.\d 1\d\.6h/.test(p.getAttribute("d") || "")), corpo = document.createElementNS(NS, "g");
  corpo.setAttribute("class", a.tipo === "Manovra" ? "sgM" : "sgC"); for (const n of [...v.childNodes]) if (n !== bin) corpo.append(n); v.prepend(corpo);
  if (bin) { if (a.tipo !== "Manovra") bin.setAttribute("class", "sgB"); }
  else if (siMuove(a.tipo)) { const t = document.createElementNS(NS, "path"); t.setAttribute("class", "sgB"); t.setAttribute("stroke-width", "1.2"); t.setAttribute("d", g === "auto" && !mz ? "M1 20.4h22" : "M1 22.4h22"); v.append(t); } /* la strada che scorre */
  if (g === "auto" && !mz) v.querySelectorAll("circle").forEach(c=>c.setAttribute("class", "sgR")); return div.innerHTML; }
function mpInMoto(a, g){ if (a.fermoDa || (frSim && frSim.pausa) || !(siMuove(a.tipo) || a.tipo === "Manovra" || a.tipo === "Camminamento")) return false;
  if (!g.f) return MP.gpsMov === true; const st = stima(a, new Date()); return !!(st && st.rem != null && st.rem > 0); }
function mpSegno(X, Y, W, H){ const el = $("mpSgn"); if (!el) return; const qui = S && S.seq && (MP.turno ? S.data === MP.turno : frSim && S.data === frSim.k), c = qui && !MP.dis ? inCorso() : -1, a = c >= 0 ? S.seq[c] : null, g = a && !MP.poiNuovo ? mpPosOra() : null;
  const sx = g ? X(g.ag ? g.ag.x : g.x) : 0, sy = g ? Y(g.ag ? g.ag.y : g.y) : 0; if (!g || sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) { el.hidden = true; return; }
  const sd = mpStdAtt(a), mz = sd && sd.kind === "spostamenti" && ["traghetto", "autozug"].includes(sd.l.mezzo) ? sd.l.mezzo : "", ch = a.tipo + "|" + mz;
  if (el.dataset.ch !== ch) { el.dataset.ch = ch; el.innerHTML = '<div class="sgP">' + (mpSegnoSvg(a, mz) || SVG('<circle cx="12" cy="12" r="4" fill="currentColor"/>')) + "</div>"; }
  const t = (MP.turno ? MP.tratte || [] : mpTratte(S.data)).find(t=>t.a.u === a.u && t.pts), n = t ? t.pts.length : 0;
  el.classList.toggle("mov", mpInMoto(a, g)); el.classList.toggle("stima", g.f === "stima"); el.classList.toggle("sx", !!t && t.pts[n-2] < t.pts[0]); el.classList.toggle("giu", sy < 100); el.style.transform = "translate(" + sx.toFixed(1) + "px," + sy.toFixed(1) + "px)"; el.hidden = false; }
let mpRaf = 0; const mpRidisegna = () => { if (!mpRaf) mpRaf = requestAnimationFrame(()=>{ mpRaf = 0; mpDisegna(); }); };


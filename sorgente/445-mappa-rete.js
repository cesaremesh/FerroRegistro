// ===== (19/12, Cesare) MAPPA FERROVIARIA: rete stilizzata di Italia e Svizzera (dati OpenStreetMap, ODbL), tutta offline. =====
// Dati in mappa/rete.json (grafo: nodi, archi semplificati, stazioni/fermate/scali) e mappa/contorni.json (terra, laghi).
// Usi: percorso del turno del giorno (località delle attività unite sulla rete), posizione stimata dagli orari, km del mese.
var MP = {rete:null, cont:null, carico:null, err:"", giorno:null, vista:null, gps:null, gpsId:null, gpsErr:"", sel:null, perc:new Map(), cerca:""};
const MP_LUOGHI = "turno.mappa.luoghi"; // località scritte nei turni → stazione scelta a mano
let mpLuoghi = (()=>{ try { return JSON.parse(localStorage.getItem(MP_LUOGHI)||"{}") || {}; } catch(e) { return {}; } })();
const mpSalvaLuoghi = () => { try { localStorage.setItem(MP_LUOGHI, JSON.stringify(mpLuoghi)); } catch(e) {} dbSicuro(()=>dbLuoghi(mpLuoghi, dbOra())); };
const MP_R = 6378137, mpY = lat => Math.log(Math.tan(Math.PI/4 + lat*Math.PI/360)) * MP_R, mpX = lon => lon * Math.PI/180 * MP_R;
const mpLat = y => (2*Math.atan(Math.exp(y/MP_R)) - Math.PI/2) * 180/Math.PI;

// (19/12, Cesare) BASE OPERATIVA: nelle impostazioni si sceglie la base e quanti km di rete caricare intorno (non tutta la mappa ogni volta).
// La rete è divisa in riquadri da 1 grado (mappa/r/x_y.json); mappa/indice.json ha l'elenco e tutte le stazioni (per cercarle per nome).
// Località preferite: prime negli elenchi, pallino blu sulla mappa; la base è una casetta.
const MP_IMPK = "turno.mappa.imp", MP_IMP0 = () => ({base:"", raggio:150, pref:[], linee:[], loco:[], poi:[]});
const mpImp = () => { if (cuFinta) return clona(cuFinta); try { const o = Object.assign(MP_IMP0(), JSON.parse(localStorage.getItem(MP_IMPK)||"null")||{}); if (!Array.isArray(o.pref)) o.pref = []; if (!Array.isArray(o.linee)) o.linee = []; if (!Array.isArray(o.loco)) o.loco = []; return o; } catch(e) { return MP_IMP0(); } };
const mpSalvaImpL = (o, importa) => { try { const fine = dbSicuro(()=>dbMappa(o, importa)); /* (25/12) date, codici ed eliminati */ const c = {}; for (const k in o) if (k[0] !== "_") c[k] = o[k]; // (20/12) si tiene ogni chiave (formato dati stabile: niente si perde)
  localStorage.setItem(MP_IMPK, JSON.stringify(Object.assign(c, {base:o.base||"", raggio:+o.raggio||0, pref:o.pref||[], linee:o.linee||[], loco:o.loco||[], poi:o.poi||[]}))); if (fine) dbSicuro(fine); } catch(e) {} };
MP.pref = new Set(mpImp().pref);
const mpJ = u => fetch(u).then(r=>{ if (!r.ok) throw new Error(u); return r.json(); });
function mpIndice(){ if (!MP.indice) MP.indice = mpJ("mappa/indice.json").then(I=>{ MP.indQ = I.q; setTimeout(dbCompleta, 0); MP.tutte = I.stazioni.map(s=>({nome:s[0], t:s[3], alias:s[4] ? s[4].split("|") : [], k:mpNorm(s[0]), ka:(s[4] ? s[4].split("|") : []).map(mpNorm), q:[s[1], s[2]]})); mpPoiTutte(); return I; }).catch(e=>{ MP.indice = null; throw e; }); return MP.indice; }
function mpCarica(){
  if (MP.carico) return MP.carico;
  baPresto(2500); // (24/12) mappa in arrivo: anche le copie dei turni svolti
  MP.carico = Promise.all([mpIndice(), mpJ("mappa/contorni.json").catch(()=>null)]).then(([I, C])=>{
    const imp = mpImp(), q = I.q, cella = Math.round(I.passo/q), b = imp.base ? I.stazioni.find(s=>s[0] === imp.base) || mpPoiQ(imp.base, I.q) : null, rag = b && imp.raggio > 0 ? imp.raggio*1000 : 0;
    const kx = 111320*q*Math.cos((b ? b[2] : 45)*q*Math.PI/180), ky = 110950*q, dist = (x, y) => Math.hypot((x - b[1])*kx, (y - b[2])*ky);
    MP.iso = null; MP.isoDati = null; const nomi = Object.keys(I.riquadri).filter(n=>{ if (!rag) return true; const [cx, cy] = n.split("_").map(Number);
      return dist(Math.max(cx*cella, Math.min(b[1], (cx + 1)*cella)), Math.max(cy*cella, Math.min(b[2], (cy + 1)*cella))) <= rag; });
    return Promise.all(nomi.map(n=>mpJ("mappa/r/" + n + ".json"))).then(TT=>{
      const id = new Map(), nodi = [], archi = []; let px = 0, py = 0;
      const glob = (x, y) => { const k = x + "," + y; let i = id.get(k); if (i === undefined) { i = nodi.length/2; id.set(k, i); nodi.push(x - px, y - py); px = x; py = y; } return i; };
      for (const T of TT) { const L = []; let x = 0, y = 0; for (let i = 0; i < T.nodi.length; i += 2) { x += T.nodi[i]; y += T.nodi[i+1]; L.push([x, y]); }
        for (const a of T.archi) { const A = L[a[0]], B = L[a[1]]; if (rag && dist(A[0], A[1]) > rag && dist(B[0], B[1]) > rag) continue;
          archi.push([glob(A[0], A[1]), glob(B[0], B[1])].concat(a.slice(2))); } }
      const stazioni = rag ? I.stazioni.filter(s=>dist(s[1], s[2]) <= rag) : I.stazioni, R0 = {q, nodi, archi, stazioni, fonte:I.fonte, data:I.data};
      mpPrepara(R0, C);
      // (20/12, Cesare) il limite è in km di PERCORRENZA REALE lungo i binari dalla base, non in linea d'aria:
      // i riquadri entro il raggio in linea d'aria bastano (la strada sui binari non è mai più corta), poi si tiene solo ciò che si raggiunge entro N km di binario.
      const Rt = MP.rete, bs = rag ? Rt.S.find(s=>s.nome === b[0]) : null;
      if (bs) { const dn = new Float64Array(Rt.NX.length).fill(Infinity), h = [];
        for (const ag of mpAgganci(bs)) { const e = Rt.E[ag.e]; for (const [n, c] of [[e.n1, ag.f*e.len], [e.n2, (1 - ag.f)*e.len]]) if (c < dn[n]) { dn[n] = c; mpHPush(h, [c, n]); } }
        while (h.length) { const [c, n] = mpHPop(h); if (c > dn[n] || c > rag) continue;
          for (const ei of Rt.adj[n]) { const e = Rt.E[ei], m = e.n1 === n ? e.n2 : e.n1, nc = c + e.len; if (nc < dn[m]) { dn[m] = nc; mpHPush(h, [nc, m]); } } }
        const fino = (e, f) => Math.min(dn[e.n1] + f*e.len, dn[e.n2] + (1 - f)*e.len);
        const archi2 = archi.filter(a=>Math.min(dn[a[0]], dn[a[1]]) <= rag);
        const st2 = stazioni.filter((s, i)=>{ const S = Rt.S[i]; if (S === bs) return true; const ag = mpAggancio(S); return !!ag && fino(Rt.E[ag.e], ag.f) <= rag; });
        // (20/12, Cesare) raggio d'azione come l'autonomia delle auto elettriche: si colora solo la fascia intorno ai binari che si raggiungono entro 50, 100, 150... km
        MP.isoDati = {Rt, dn, rag}; // la griglia del raggio d'azione si calcola solo quando serve (casella attiva)
        mpPrepara({...R0, archi:archi2, stazioni:st2}, C); }
      MP.base = b ? MP.rete.S.find(s=>s.nome === b[0]) || null : null; MP.raggio = rag/1000; MP.pref = new Set(imp.pref);
    });
  }).catch(e=>{ MP.err = "Dati della mappa non trovati."; MP.carico = null; throw e; });
  return MP.carico;
}
function mpRicarica(){ MP.rete = null; MP.carico = null; MP.perc.clear(); MP.vista = null; MP.sel = null; MP.selL = null; MP.base = null; try { mpMiniChiave = ""; mpVelCache.clear(); } catch(e) {} }
function mpPrepara(R, C){
  const q = R.q, nN = R.nodi.length/2, NX = new Float64Array(nN), NY = new Float64Array(nN), QX = new Int32Array(nN), QY = new Int32Array(nN); let x = 0, y = 0;
  for (let i = 0; i < nN; i++) { x += R.nodi[2*i]; y += R.nodi[2*i+1]; QX[i] = x; QY[i] = y; NX[i] = mpX(x*q); NY[i] = mpY(y*q); }
  // archi: punti proiettati in un unico Float64Array, con inizio/fine e scatola
  let tot = 0; for (const a of R.archi) tot += (a.length - 4)/2 + 2;
  const P = new Float64Array(tot*2), E = []; let k = 0;
  const adj = Array.from({length:nN}, ()=>[]);
  for (const a of R.archi) {
    const [n1, n2, cls, len] = a, o = k;
    P[2*k] = NX[n1]; P[2*k+1] = NY[n1]; k++;
    let ux = QX[n1], uy = QY[n1]; // gli spostamenti interni partono dal nodo iniziale, in unità q
    for (let i = 4; i < a.length; i += 2) { ux += a[i]; uy += a[i+1]; P[2*k] = mpX(ux*q); P[2*k+1] = mpY(uy*q); k++; }
    P[2*k] = NX[n2]; P[2*k+1] = NY[n2]; k++;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = o; i < k; i++) { const px = P[2*i], py = P[2*i+1]; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
    const e = {n1, n2, cls, len, o, n:k-o, x0, y0, x1, y1, i:E.length}; E.push(e);
    const peso = len * ((cls & 3) === 2 ? 1.3 : 1) * (cls & 4 ? 3 : 1) * (cls & 64 ? 1.5 : 1) * (cls & 128 ? 2 : 1); e.w = peso; // +64: raccordo in stazione, solo per i percorsi
    adj[n1].push(e.i); adj[n2].push(e.i);
  }
  // griglia per trovare in fretta archi e stazioni vicini (celle da ~8 km)
  const G = 8000, gr = new Map(), cella = (cx, cy) => cx + "," + cy;
  for (const e of E) for (let cx = Math.floor(e.x0/G); cx <= Math.floor(e.x1/G); cx++) for (let cy = Math.floor(e.y0/G); cy <= Math.floor(e.y1/G); cy++) { const c = cella(cx, cy); (gr.get(c) || gr.set(c, []).get(c)).push(e.i); }
  const S = R.stazioni.map((s, i)=>({i, nome:s[0], x:mpX(s[1]*q), y:mpY(s[2]*q), t:s[3], alias:s[4] ? s[4].split("|") : [], k:mpNorm(s[0])}));
  for (const s of S) s.ka = s.alias.map(mpNorm);
  for (const p of mpImp().poi || []) S.push({i:S.length, nome:p.nome, x:p.x, y:p.y, t:p.t, alias:[], k:mpNorm(p.nome), ka:[], poi:true, num:p.num, pid:p.id}); // (20/12, Cesare) punti aggiunti da te
  const Cn = C ? {terra:mpAnelli(C.terra, C.q), laghi:mpAnelli(C.laghi, C.q)} : null;
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity; for (const s of S) { bx0 = Math.min(bx0, s.x); bx1 = Math.max(bx1, s.x); by0 = Math.min(by0, s.y); by1 = Math.max(by1, s.y); }
  const bg = mpBinariGrafo(NX, NY, P, E, adj, gr, G); MP.prepArgs = [R, C]; /* (21/12, Cesare) binari aggiunti dall'editor */
  MP.rete = {NX:bg ? bg.NX : NX, NY:bg ? bg.NY : NY, P:bg ? bg.P : P, E, adj, gr, G, S, fonte:R.fonte, data:R.data, box:[bx0, by0, bx1, by1]}; MP.cont = Cn;
}
// (20/12, Cesare: con le fasce disegnate come tratti larghi l'app rallentava) il raggio d'azione è un'immagine a celle di 1 km, calcolata una sola volta al caricamento:
// ogni cella prende la fascia (0 = entro 50 km, 1 = entro 100 km...) del binario raggiunto più vicino entro 9 km; il bordo è la cella che confina con una fascia più lontana o col vuoto
function mpIsoGriglia(Rt, dn, rag){
  const cel = 1000, R = 9, nb = Math.max(1, Math.ceil(rag/50000 - 1e-9)), P = Rt.P; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < dn.length; i++) if (dn[i] <= rag) { const x = Rt.NX[i], y = Rt.NY[i]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (!isFinite(x0)) return null; x0 -= (R + 2)*cel; y0 -= (R + 2)*cel; x1 += (R + 2)*cel; y1 += (R + 2)*cel;
  const w = Math.ceil((x1 - x0)/cel), h = Math.ceil((y1 - y0)/cel), g = new Uint8Array(w*h).fill(255), off = [], cross = [];
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx*dx + dy*dy <= R*R) off.push(dx, dy);
  const timbra = (x, y, b) => { const cx = Math.floor((x - x0)/cel), cy = Math.floor((y1 - y)/cel); for (let k = 0; k < off.length; k += 2) { const i = (cy + off[k+1])*w + cx + off[k]; if (g[i] > b) g[i] = b; } };
  for (const e of Rt.E) { const d1 = dn[e.n1], d2 = dn[e.n2]; if (d1 > rag && d2 > rag) continue;
    let tot = 0; for (let i = 1; i < e.n; i++) tot += Math.hypot(P[2*(e.o+i)] - P[2*(e.o+i-1)], P[2*(e.o+i)+1] - P[2*(e.o+i-1)+1]); tot = tot || 1;
    let cum = 0, pb = -1, qx = 0, qy = 0, qd = 0; // (20/12, Cesare) dove il binario passa da una fascia all'altra: lì va l'etichetta dei km
    for (let i = 1; i < e.n; i++) { const ax = P[2*(e.o+i-1)], ay = P[2*(e.o+i-1)+1], bx = P[2*(e.o+i)], by = P[2*(e.o+i)+1], sl = Math.hypot(bx - ax, by - ay), m = Math.max(1, Math.ceil(sl/cel));
      for (let k = (i === 1 ? 0 : 1); k <= m; k++) { const t = k/m, u = (cum + t*sl)/tot, dd = Math.min(d1 + u*e.len, d2 + (1 - u)*e.len), sx = ax + t*(bx - ax), sy = ay + t*(by - ay), bb = Math.floor(dd/50000);
        if (pb >= 0 && bb !== pb && dd !== qd) for (let j = Math.min(bb, pb) + 1; j <= Math.max(bb, pb); j++) { if (j*50000 > rag + 1) continue; const f = (j*50000 - qd)/(dd - qd), su = dd > qd ? 1 : -1, ll = Math.hypot(sx - qx, sy - qy) || 1; cross.push([qx + f*(sx - qx), qy + f*(sy - qy), j*50, su*(sx - qx)/ll, su*(sy - qy)/ll, j]); }
        pb = bb; qx = sx; qy = sy; qd = dd; if (dd > rag) continue;
        timbra(sx, sy, Math.min(nb - 1, Math.max(0, Math.ceil(dd/50000) - 1))); }
      cum += sl; } }
  const hex = h => [1, 3, 5].map(i=>parseInt(h.trim().slice(i, i + 2), 16)), b0 = hex(mpVar("--s1")), b1 = hex(mpVar("--c-treno")), bo = hex(mpVar("--c-acc"));
  const col = Array.from({length:nb}, (_, b)=>{ const u = nb > 1 ? .7 - .58*b/(nb - 1) : .5; return b0.map((v, i)=>Math.round(v + (b1[i] - v)*u)); });
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const cx = cv.getContext("2d"), im = cx.createImageData(w, h), px = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y*w + x, b = g[i]; if (b === 255) continue;
    const bordo = x === 0 || y === 0 || x === w - 1 || y === h - 1 || g[i-1] > b || g[i+1] > b || g[i-w] > b || g[i+w] > b, c = bordo ? bo : col[b];
    px[4*i] = c[0]; px[4*i+1] = c[1]; px[4*i+2] = c[2]; px[4*i+3] = 255; }
  cx.putImageData(im, 0, 0);
  // (20/12, Cesare) l'etichetta va proprio sull'isolinea: dal punto del binario si va verso le distanze maggiori fino al bordo vero della fascia
  for (const c of cross) { let lx = c[0], ly = c[1]; for (let t = 0; t <= 14000; t += 250) { const px = c[0] + c[3]*t, py = c[1] + c[4]*t, gx = Math.floor((px - x0)/cel), gy = Math.floor((y1 - py)/cel);
      if (gx < 0 || gy < 0 || gx >= w || gy >= h) break; const b = g[gy*w + gx]; if (b === 255 || b > c[5] - 1) { lx = px - c[3]*125; ly = py - c[4]*125; break; } }
    c[0] = lx; c[1] = ly; }
  return {cv, x0, y1, cel, w, h, cross}; }
function mpAnelli(L, q){ return L.map(fl=>{ const a = new Float64Array(fl.length); let x = 0, y = 0; for (let i = 0; i < fl.length; i += 2) { x += fl[i]; y += fl[i+1]; a[i] = mpX(x*q); a[i+1] = mpY(y*q); } return a; }); }

// --- nomi: le località scritte nei turni diventano stazioni della rete ---
const MP_ABBR = [[/\bc\.?le\b/g, "centrale"], [/\bp\.?ta\b/g, "porta"], [/\bp\.?zza\b/g, "piazza"], [/\bsmist\.?\b/g, "smistamento"], [/\bsc\.?\b/g, "scalo"], [/\bs\.\s*/g, "san "], [/\bst\.\s*/g, "sankt "], [/\bstaz\.?\b/g, ""], [/\bstazione\b/g, ""], [/\bf\.?s\.?\b/g, ""], [/\brfi\b/g, ""]];
function mpNorm(t){ let s = String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  for (const [r, v] of MP_ABBR) s = s.replace(r, v);
  return s.replace(/[^a-z0-9]+/g, " ").trim(); }
const mpPreferita = nome => !!(MP.pref && MP.pref.has(nome)) || !!(MP.base && MP.base.nome === nome);
const MP_PRI = [0, 3, 2, 3, 1]; // stazione, fermata, scalo, posto di servizio, stazione merci: a parità, prima le stazioni
function mpTrova(testo){ // {s, certo} oppure null
  const t = String(testo||"").trim(); if (!t || !MP.rete) return null; const k = mpNorm(t); if (!k) return null;
  if (mpLuoghi[k] != null) { const s = MP.rete.S.find(x=>x.nome === mpLuoghi[k]); if (s) return {s, certo:true, scelta:true}; }
  const S = MP.rete.S, ug = S.filter(s=>s.k === k || s.ka.includes(k));
  if (ug.length) return {s:ug.sort((a, b)=>(MP_PRI[a.t] ?? 1) - (MP_PRI[b.t] ?? 1))[0], certo:ug.length === 1};
  const c = mpCandidati(t, 6); return c.length ? {s:c[0], certo:false} : null;
}
function mpCandidati(testo, n, lista){
  const k = mpNorm(testo), SS = lista || (MP.rete && MP.rete.S); if (!k || !SS) return []; const tq = k.split(" ");
  const pt = s => { let best = -1; for (const kk of [s.k, ...s.ka]) { const tn = kk.split(" ");
      if (!tq.every(w=>tn.some(x=>x.startsWith(w)))) continue;
      let p = 100 - Math.abs(tn.length - tq.length) * 8 - (MP_PRI[s.t] ?? 1) * 3 - (kk.length - k.length) * .3; if (kk.startsWith(k)) p += 20; if (tn[0].startsWith(tq[0])) p += 10; best = Math.max(best, p); }
    return best >= 0 && mpPreferita(s.nome) ? best + 60 : best; };
  const r = []; for (const s of SS) { const p = pt(s); if (p >= 0) r.push([p, s]); }
  return r.sort((a, b)=>b[0] - a[0]).slice(0, n).map(x=>x[1]);
}

// --- geometria: punto della rete più vicino ---
function mpVicini(x, y, max){ // per ogni arco vicino, il suo punto più vicino (dal più vicino)
  const R = MP.rete, G = R.G, cx = Math.floor(x/G), cy = Math.floor(y/G), raggio = Math.ceil((max || 3000)/G), per = new Map(), cl = Math.cos(mpLat(y)*Math.PI/180);
  for (let i = cx - raggio; i <= cx + raggio; i++) for (let j = cy - raggio; j <= cy + raggio; j++) for (const ei of (R.gr.get(i + "," + j) || [])) {
    if (per.has(ei)) continue; const e = R.E[ei]; let pr = 0, best = null;
    for (let h = 0; h < e.n - 1; h++) { const a = e.o + h, ax = R.P[2*a], ay = R.P[2*a+1], bx = R.P[2*a+2], by = R.P[2*a+3], dx = bx - ax, dy = by - ay, l2 = dx*dx + dy*dy;
      const t = l2 ? Math.max(0, Math.min(1, ((x - ax)*dx + (y - ay)*dy)/l2)) : 0, px = ax + t*dx, py = ay + t*dy, d = Math.hypot(x - px, y - py), sl = Math.sqrt(l2);
      if (!best || d < best.d) best = {e:ei, d, x:px, y:py, lungo:pr + t*sl, seg:h};
      pr += sl; }
    best.f = pr ? best.lungo/pr : 0; best.dm = best.d * cl; // metri veri (Mercatore → terreno)
    if (best.dm <= (max || 3000)) per.set(ei, best); }
  return [...per.values()].sort((a, b)=>a.dm - b.dm);
}
function mpVicino(x, y, max){ return mpVicini(x, y, max)[0] || null; }
function mpAggancio(s){ if (s.ag === undefined) s.ag = mpVicino(s.x, s.y, 3000); return s.ag; }
// (19/12) una stazione si aggancia a tutti i binari vicini (fino a 250 m oltre il più vicino): così un binario
// che nei dati non si collega in stazione (es. Rho) non costringe a giri lunghi
function mpAgganci(s){ if (s.ags === undefined) { const L = mpVicini(s.x, s.y, 3000); s.ags = L.length ? L.filter(a=>a.dm <= L[0].dm + 250).slice(0, 8) : []; } return s.ags; }

// --- percorso più breve sulla rete (A*), con i pezzi di arco all'inizio e alla fine ---
function mpPercorso(sa, sb){
  const ch = sa.i + ">" + sb.i; if (MP.perc.has(ch)) return MP.perc.get(ch);
  const R = MP.rete, AA = mpAgganci(sa), BB = mpAgganci(sb); let ris = null;
  if (sa === sb) ris = {km:0, pts:[]};
  else if (AA.length && BB.length) {
    let meglio = Infinity, fineDi = null;
    for (const A of AA) for (const B of BB) if (A.e === B.e) { const e = R.E[A.e], c = Math.abs(A.f - B.f) * e.w + 2*(A.dm + B.dm);
      if (c < meglio) { meglio = c; fineDi = {stesso:true, A, B}; } }
    const cl = Math.cos(mpLat(sb.y)*Math.PI/180), h = n => Math.max(0, Math.hypot(R.NX[n] - sb.x, R.NY[n] - sb.y) * cl * .9 - 500);
    const dist = new Map(), prev = new Map(), heap = [];
    const push = (n, d, p) => { if (dist.has(n) && dist.get(n) <= d) return; dist.set(n, d); prev.set(n, p); mpHPush(heap, [d + h(n), d, n]); };
    for (const A of AA) { const e = R.E[A.e], pen = 2*A.dm; push(e.n1, A.f * e.w + pen, {A}); push(e.n2, (1 - A.f) * e.w + pen, {A}); }
    const fine = new Map(); for (const B of BB) { const e = R.E[B.e], pen = 2*B.dm;
      for (const [n, c] of [[e.n1, B.f * e.w + pen], [e.n2, (1 - B.f) * e.w + pen]]) if (!fine.has(n) || fine.get(n).c > c) fine.set(n, {c, B}); }
    let giri = 0;
    while (heap.length && giri++ < 400000) { const [f, d, n] = mpHPop(heap); if (d > dist.get(n)) continue; if (f >= meglio) break;
      const fn = fine.get(n); if (fn && d + fn.c < meglio) { meglio = d + fn.c; fineDi = {n, B:fn.B}; }
      for (const ei of R.adj[n]) { const e = R.E[ei]; const m = e.n1 === n ? e.n2 : e.n1; push(m, d + e.w, ei); } }
    if (fineDi && fineDi.stesso) { const e = R.E[fineDi.A.e]; ris = {km: Math.abs(fineDi.A.f - fineDi.B.f) * e.len / 1000, pts: mpPezzo(e, fineDi.A.f, fineDi.B.f)}; }
    else if (fineDi) { const archi = []; let n = fineDi.n; while (typeof prev.get(n) === "number") { const e = R.E[prev.get(n)]; archi.push([e, e.n2 === n]); n = e.n2 === n ? e.n1 : e.n2; }
      archi.reverse(); const A = prev.get(n).A, eA = R.E[A.e], B = fineDi.B, eB = R.E[B.e], pts = [];
      let lun = (n === eA.n1 ? A.f : 1 - A.f) * eA.len; pts.push(...mpPezzo(eA, A.f, n === eA.n1 ? 0 : 1));
      for (const [e, avanti] of archi) { lun += e.len; pts.push(...mpPezzo(e, avanti ? 0 : 1, avanti ? 1 : 0)); }
      lun += (fineDi.n === eB.n1 ? B.f : 1 - B.f) * eB.len; pts.push(...mpPezzo(eB, fineDi.n === eB.n1 ? 0 : 1, B.f));
      ris = {km: lun/1000, pts}; }
  }
  MP.perc.set(ch, ris); return ris;
}
function mpPezzo(e, f0, f1){ // punti dell'arco tra due frazioni della sua lunghezza (anche al contrario)
  const R = MP.rete, L = [0]; for (let h = 0; h < e.n - 1; h++) { const a = e.o + h; L.push(L[h] + Math.hypot(R.P[2*a+2] - R.P[2*a], R.P[2*a+3] - R.P[2*a+1])); }
  const T = L[L.length-1] || 1, at = f => { const d = f*T; let h = 0; while (h < e.n - 2 && L[h+1] < d) h++; const a = e.o + h, s = (L[h+1] - L[h]) || 1, t = (d - L[h])/s; return [R.P[2*a] + t*(R.P[2*a+2] - R.P[2*a]), R.P[2*a+1] + t*(R.P[2*a+3] - R.P[2*a+1]), h]; };
  const [xa, ya, ha] = at(f0), [xb, yb, hb] = at(f1), out = [xa, ya];
  if (f0 <= f1) for (let h = ha + 1; h <= hb; h++) out.push(R.P[2*(e.o+h)], R.P[2*(e.o+h)+1]);
  else for (let h = ha; h > hb; h--) out.push(R.P[2*(e.o+h)], R.P[2*(e.o+h)+1]);
  out.push(xb, yb); return out;
}
function mpHPush(h, v){ h.push(v); let i = h.length - 1; while (i) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } }
function mpHPop(h){ const t = h[0], l = h.pop(); if (h.length) { h[0] = l; let i = 0; for (;;) { const a = 2*i + 1, b = a + 1; let m = i; if (a < h.length && h[a][0] < h[m][0]) m = a; if (b < h.length && h[b][0] < h[m][0]) m = b; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; } } return t; }

// --- le tratte di un giorno: treno, scorta, vettura sulla rete; auto in linea retta ---
const MP_GR = {treno:"--c-treno", scorta:"--c-sc", vettura:"--c-sp", auto:"--c-sp"};
function mpFonte(k){ const {s, p} = giornoDati(k); return s && s.seq && s.seq.length ? {f:"s", d:s, seq:s.seq} : {f:"p", d:p, seq:(p && p.attivita || []).map(daProg)}; }
function mpSeqDi(k){ return mpFonte(k).seq; }
function mpTrattaPunti(st){ // percorso lungo i binari che tocca le stazioni nell'ordine (partenza, passaggi, arrivo)
  let km = 0, pts = []; for (let i = 1; i < st.length; i++) { const p = mpPercorso(st[i-1], st[i]); if (!p) return null; km += p.km; pts = pts.concat(p.pts); } return {km, pts}; }
function mpTratte(k){
  const out = [];
  mpSeqDi(k).forEach((a, idx)=>{ const mk = a.tipo === "Manovra" ? "man" : a.tipo === "Camminamento" ? "cam" : null, g = mk || gruppo(a.tipo); if (!MP_GR[g] && !mk) return; // (20/12, Cesare) manovre e camminamenti solo se le località sono sulla mappa
    if (baUsa(a, k)) { out.push(baTratta(a, idx, g)); return; } // (24/12, Cesare) turno svolto: la sua copia, non i dati di adesso
    const da = a.da || (idx === 0 ? mpImp().base || "" : ""); // (20/12, Cesare) la prima attività del turno parte dalla base operativa
    const sk = mpTipoK(a.tipo); if (sk && a.manRif && a.manRif.id) { const gk = mpKMappa(sk).find(x=>x.l.id === a.manRif.id); if (gk) { const inv = sk === "spostamenti" && a.manRif.inv, kl = inv ? mpInv(gk.l) : gk.l, sa = mpRisolvi(kl.da, kl.daRif), sb = mpRisolvi(kl.a, kl.aRif); let pts = gk.pts; if (inv) { pts = []; for (let i = gk.pts.length - 2; i >= 0; i -= 2) pts.push(gk.pts[i], gk.pts[i+1]); }
      if (sa && sb) { out.push({a, idx, g, da:kl.da, al:kl.a, A:{s:sa, certo:true}, B:{s:sb, certo:true}, V:[], km:gk.km, pts, retta:gk.aria, col:kl.col || MP_KIND[sk].col, ist:mpNomeK(kl)}); return; } } } /* (21/12, Cesare) instradamento scelto: il suo percorso */
    if (!da || !a.a) { if (mk) return; if (k) out.push({a, idx, g, da, al:a.a||"", A:null, B:null, km:null, pts:null, retta:g === "auto", vuota:true}); return; } // da disegnare sulla mappa
    if (mpNorm(da) === mpNorm(a.a) && !(a.via && a.via.length)) return;
    const rv = (n, r) => { const s = r && r.id ? mpRisolvi(n, r) : null; return s ? {s, certo:true} : mpTrova(n); };
    const A = rv(da, a.daRif), B = rv(a.a, a.aRif), V = (a.via || []).map(mpTrova), t = {a, idx, g, da, al:a.a, A, B, V, km:null, pts:null, retta:g === "auto" || g === "cam" || !!a.aria};
    if (mk) { if (!A || !B || A.s === B.s) return; t.col = MP_KIND[mk === "man" ? "manovre" : "camminamenti"].col; } // (20/12, Cesare) in linea d'aria solo se chiesto (a.aria)
    if (A && B) { if (t.retta) { t.pts = [A.s.x, A.s.y, B.s.x, B.s.y]; t.km = Math.hypot(B.s.x - A.s.x, B.s.y - A.s.y) * Math.cos(mpLat((A.s.y + B.s.y)/2)*Math.PI/180) / 1000; }
      else { const p = (k && !a.lin && !mpLinVivo(k) ? mpTrattaPunti : st=>mpLinPerc(a, st))([A.s, ...V.filter(Boolean).map(v=>v.s), B.s]); if (p) { t.km = p.km; t.pts = p.pts; } else t.noRete = true; } }
    out.push(t); });
  return out;
}
function mpGiorniMese(mese){ const [y, m] = mese.split("-").map(Number), n = new Date(y, m, 0).getDate(), ks = [];
  for (let d = 1; d <= n; d++) { const k = mese + "-" + pad(d); ks.push(k); if (giornoInfo(id2(k))) ks.push(id2(k)); } return ks; }
function mpKmMese(mese){ const r = {treno:0, scorta:0, vettura:0, auto:0, giorni:0, mancano:new Set()};
  for (const k of mpGiorniMese(mese)) { const T = mpTratte(k); if (T.length) r.giorni++;
    for (const t of T) { if (t.vuota || !(t.g in r)) continue; if (t.km != null) r[t.g] += t.km; else { if (!t.A) r.mancano.add(t.da); if (!t.B) r.mancano.add(t.al); } } }
  return r; }
const mpKm = v => (Math.round(v*10)/10).toLocaleString("it-IT", {minimumFractionDigits: v < 100 ? 1 : 0, maximumFractionDigits: v < 100 ? 1 : 0}) + " km";


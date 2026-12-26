// ===== (20/12, Cesare) MAPPA TURNO, LINEE CON DUE SENSI, PRESTAZIONI, TEMPI DI PERCORRENZA, RAGGIO D'AZIONE A TEMPO =====
function mpG(k){ return !MP.turno && !!mpVis[k]; } // linee preferite, conoscenza linea e raggio d'azione in km: solo nella mappa generale
function mpCol(c){ return c && c[0] !== "-" ? c : mpVar(c); }
function mpCss(c){ return c && c[0] !== "-" ? c : "var(" + c + ")"; }
function mpHM(d){ return d ? pad(d.getHours()) + ":" + pad(d.getMinutes()) : ""; }
// una linea è una sola anche nei due sensi: cambiano solo le prestazioni (prest da → a, prestR a → da). Le voci "unita" sono i vecchi sensi opposti già fusi.
function mpLineeVere(o){ return ((o || mpImp()).linee || []).filter(l=>l && !l.unita); }
function mpUnisciSensi(L){ let c = false; if (!Array.isArray(L)) return c; const rv = l => JSON.stringify((l.via || []).slice().reverse());
  L.forEach((l, i)=>{ if (!l || l.unita) return; for (let j = i + 1; j < L.length; j++) { const o = L[j]; if (!o || o.unita || o.da !== l.a || o.a !== l.da || JSON.stringify(o.via || []) !== rv(l)) continue;
      if (!l.id) l.id = fdId("l"); if (!(l.prestR || []).length && (o.prest || []).length) l.prestR = JSON.parse(JSON.stringify(o.prest)); if (!l.ult || (o.ult && o.ult > l.ult)) { if (o.ult) l.ult = o.ult; }
      o.unita = l.id; c = true; break; } });
  return c; }
const MP_PREST0 = {loco:["Tutte"], t:2500}; // (20/12, Cesare) se non è scritta: tutte le locomotive, 2500 t
function mpPrestNome(l){ return l && l.naz === "ch" ? "Peso norma" : "Prestazione"; } // (20/12, Cesare) nelle linee svizzere
function mpPrestSenso(l, rov){ const P = (rov ? l.prestR : l.prest) || []; return P.length ? P : [MP_PREST0]; }
/* (22/12, Cesare) dal quinto viaggio, per linea e per senso, quelli lontani più del 25% dalla media restano salvati (fuori: true) ma non contano.
   Si tengono i 5 più recenti che contano e i 5 più recenti fuori media. Il primo a uscire è il più lontano, poi la media si rifà. */
const MP_SCARTO = .25, mpMediaDi = B => B.reduce((s, v)=>s + v.min, 0)/B.length;
function mpTempiValuta(T){ const E = (T || []).filter(t=>t && t.d && t.min > 0).sort((p, q)=>q.d.localeCompare(p.d)); let B = E.filter(t=>!t.fuori).slice(0, 5); const F = E.filter(t=>t.fuori);
  if (B.length + F.length >= 5) while (B.length > 1) { const m = mpMediaDi(B), x = B.reduce((p, q)=>Math.abs(q.min - m) > Math.abs(p.min - m) ? q : p); if (Math.abs(x.min - m) <= MP_SCARTO*m) break; x.fuori = true; F.push(x); B = B.filter(t=>t !== x); }
  return [...B, ...F.sort((p, q)=>q.d.localeCompare(p.d)).slice(0, 5)].sort((p, q)=>q.d.localeCompare(p.d)); }
function mpTempiAgg(T, e){ const B = (T || []).filter(t=>!t.fuori); if ((T || []).length >= 5 && B.length) { const m = mpMediaDi(B); if (Math.abs(e.min - m) > MP_SCARTO*m) e.fuori = true; } return mpTempiValuta([...(T || []), e]); } /* il viaggio nuovo si confronta con la media di prima */
function mpTempiMedia(l, rov){ const T = (rov ? l.tempiR : l.tempi) || [], B = T.filter(t=>!t.fuori); return T.length >= 5 && B.length ? mpMediaDi(B) : (rov ? l.medR : l.med) || null; } // med, medR = tempo medio arrivato con la base, finché non hai i tuoi 5 viaggi
function mpVicinoPts(pts, x, y){ let bi = -1, bd = Infinity; for (let i = 0; i < pts.length; i += 2) { const d = Math.hypot(pts[i] - x, pts[i+1] - y); if (d < bd) { bd = d; bi = i/2; } } return {i:bi, d:bd * Math.cos(mpLat(y)*Math.PI/180)}; }
// la linea è percorsa per intero (da un estremo all'altro, tutte le celle da 500 m tranne piccole differenze di disegno): {rov} = verso a → da
function mpIntera(g, pts, cel){ const cs = [...mpCelle(g.pts, new Set())]; if (!cs.length) return null; let s = 0; for (const c of cs) if (cel.has(c)) s++; if (s < .95*cs.length) return null;
  const n = g.pts.length, pa = mpVicinoPts(pts, g.pts[0], g.pts[1]), pb = mpVicinoPts(pts, g.pts[n-2], g.pts[n-1]); if (pa.d > 500 || pb.d > 500 || pa.i === pb.i) return null; return {rov: pb.i < pa.i}; }
// tratto della prestazione (l.tr) sul percorso della linea: indici nei punti della linea, in ordine da → a
function mpTrattoLinea(g, l){ const n = g.pts.length/2; if (!l.tr) return [0, n - 1]; const sa = mpRisolvi(l.tr.da, l.tr.daRif), sb = mpRisolvi(l.tr.a, l.tr.aRif); if (!sa || !sb) return [0, n - 1];
  const a = mpVicinoPts(g.pts, sa.x, sa.y).i, b = mpVicinoPts(g.pts, sb.x, sb.y).i; return a <= b ? [a, b] : [b, a]; }
// PRESTAZIONI sulla Mappa turno: dove il treno impegna il tratto di una linea, all'estremo da cui entra, la prestazione massima del suo senso (in rosso)
function mpPrestTurno(T){ const out = []; if (!MP.rete) return out; const G = mpLineeMappa();
  for (const t of T) { if (t.g !== "treno" || !t.pts || t.pts.length < 4) continue; const cel = mpCelle(t.pts, new Set());
    for (const g of G) { const l = g.linee[0], [ja, jb] = mpTrattoLinea(g, l); if (jb <= ja) continue;
      const sub = g.pts.slice(2*ja, 2*jb + 2), cs = [...mpCelle(sub, new Set())]; if (!cs.length) continue; let s = 0; for (const c of cs) if (cel.has(c)) s++; if (s < .8*cs.length) continue;
      const pa = mpVicinoPts(t.pts, sub[0], sub[1]), pb = mpVicinoPts(t.pts, sub[sub.length - 2], sub[sub.length - 1]); if (pa.d > 500 || pb.d > 500 || pa.i === pb.i) continue;
      const avanti = pa.i < pb.i, P = mpPrestSenso(l, !avanti), mia = String(t.a.loco || "").trim().toUpperCase(), sel = mia ? P.filter(p=>mpLocoL(p.loco).some(x=>x.toUpperCase() === mia)) : [];
      out.push({x:avanti ? sub[0] : sub[sub.length - 2], y:avanti ? sub[1] : sub[sub.length - 1], righe:[mpPrestNome(l) + " max", ...(sel.length ? sel : P).map(p=>mpLocoL(p.loco).join(", ") + " " + p.t + " t")]}); } }
  return out; }
// (26/12, Cesare) ORARI PREVISTI nella Mappa turno: gli stessi della vista Turno (pvPiano e stima), senza un secondo calcolo. Solo orari: mai la posizione, e niente si salva
function mpPrevisti(k, now){ const out = new Map(); if (!S || !S.seq || S.data !== k || S.cassa || modifica || concluso()) return out; const P = pvPiano(now);
  for (const a of S.seq) { const v = P && P.v.get(a.u); if (a.stato === "corso") { const s = stima(a, now, true), fin = v ? v.fin : s && s.eta; if (fin) out.set(a.u, {fin, o:s && s.gps && s.gps.o}); } else if (a.stato === "prog" && v) out.set(a.u, v); }
  return out; }
// S, R, S+R in alto accanto all'orario, come un indice: gli stessi colori dei simboli della vista Turno
var MP_SG = 13;
function mpApiceL(k){ return k ? k.split("+").length*MP_SG + (k.length > 1 ? 5 : 0) + 3 : 0; }
function mpApice(x, px, py, k, C){ if (!k) return; px += 3; x.save(); x.textAlign = "center"; x.font = "600 10px " + mpVar("--f-tit"); k.split("+").forEach((c, i)=>{ if (i) { x.fillStyle = C.mut; x.fillText("+", px + 2.5, py - 3); px += 5; } x.beginPath(); x.arc(px + MP_SG/2, py - 6.5, 5.5, 0, 7); x.lineWidth = 1.2; x.strokeStyle = x.fillStyle = c === "R" ? mpVar("--ok") : C.ink; x.stroke(); x.fillText(c, px + MP_SG/2, py - 3); px += MP_SG; }); x.restore(); }
// ORARI sulla Mappa turno: sopra le località di partenza e arrivo dei treni; con programmato ed effettivo, il ritardo (+) o l'anticipo (−) tra parentesi
function mpOrari(T){ const per = new Map(), PR = mpPrevisti(MP.turno, new Date()), add = (s, r) => { if (s && r) (per.get(s) || per.set(s, []).get(s)).push(r); };
  const riga = (sg, p, e, v, o) => { if (!e && v) { const n = p ? Math.round((v - p)/60000) : 0; return {t:sg + " " + (p ? mpHM(p) + " → " : "") + "prev. " + mpHM(v) + (p ? " (" + (n > 0 ? "+" + n : n < 0 ? "−" + (-n) : "0") + ")" : ""), k:pvSigla(o)}; } if (!p && !e) return null; if (!p || !e) return sg + " " + mpHM(p || e); const dm = Math.round((e - p)/60000); return sg + " " + mpHM(p) + " → " + mpHM(e) + " (" + (dm > 0 ? "+" + dm : dm < 0 ? "−" + (-dm) : "0") + ")"; };
  for (const t of T) { if (t.g !== "treno" || !t.A || !t.B) continue; const a = t.a, v = PR.get(a.u) || {};
    add(t.A.s, riga("p", D(a.p_ini), a.inizio ? D(a.inizio) : null, v.ini, v.oi)); add(t.B.s, riga("a", fineProg(a), a.fine ? D(a.fine) : null, v.fin, v.o)); }
  return per; }
setInterval(()=>{ if (location.hash === "#mappa" && MP.turno && MP.rete && !MP.dis && mpVis.ora) mpRidisegna(); }, 10000);
function mpBolla(x, px, py, righe, col, C){ x.font = "600 13px " + mpVar("--f-tit"); const R = righe.map(r=>typeof r === "string" ? {t:r, k:""} : r), L = R.map(r=>x.measureText(r.t).width), w = Math.max(...R.map((r, i)=>L[i] + mpApiceL(r.k))) + 12, h = righe.length*16 + 6, bx = px - w/2, by = py - 12 - h;
  x.beginPath(); if (x.roundRect) x.roundRect(bx, by, w, h, 6); else x.rect(bx, by, w, h); x.fillStyle = C.bg; x.fill(); x.lineWidth = 1.5; x.strokeStyle = col; x.stroke();
  x.fillStyle = col; x.textAlign = "center"; R.forEach((r, i)=>{ const sx = px - mpApiceL(r.k)/2, y = by + 16 + i*16; x.fillText(r.t, sx, y); mpApice(x, sx + L[i]/2, y, r.k, C); }); x.textAlign = "start"; return h + 6; }
function mpTurnoEtich(x, X, Y, C, fT){ const off = new Map(), bolla = (p, righe, col) => { const k = Math.round(X(p.x)/4) + "," + Math.round(Y(p.y)/4), o = off.get(k) || 0; off.set(k, o + mpBolla(x, X(p.x), Y(p.y) - o, righe, col, C)); };
  const err = mpVar("--err");
  if (mpVis.tiso) { const R = MP.tisoR; if (R && R.p) { x.beginPath(); x.arc(X(R.p.x), Y(R.p.y), 8, 0, 7); x.fillStyle = C.ink; x.fill(); x.lineWidth = 3; x.strokeStyle = C.acc; x.stroke(); bolla(R.p, R.p.righe, C.acc); }
    if (R && !R.err) {
      const ca = mpVar("--c-acc"); x.font = fT; x.lineWidth = 1; x.textAlign = "center";
      for (const c of R.cross) { const tx = c.h + " h", tw = x.measureText(tx).width + 12, bx = X(c.x) - tw/2, by = Y(c.y) - 9; x.beginPath(); if (x.roundRect) x.roundRect(bx, by, tw, 18, 9); else x.rect(bx, by, tw, 18); x.fillStyle = C.bg; x.fill(); x.strokeStyle = ca; x.stroke(); x.fillStyle = ca; x.fillText(tx, bx + tw/2, by + 13.5); }
      x.textAlign = "start";
      if (R.fm) { const F = R.fm; x.beginPath(); x.arc(X(F.x), Y(F.y), 8, 0, 7); x.fillStyle = err; x.fill(); x.lineWidth = 2; x.strokeStyle = C.bg; x.stroke(); const s = F.loc, un = s && Math.hypot(X(s.x) - X(F.x), Y(s.y) - Y(F.y)) < 70; bolla(F, ["Fine max " + mpHM(F.ora), ...(un ? ["Non raggiungibile: " + s.nome] : [])], err);
        if (s) { x.beginPath(); x.arc(X(s.x), Y(s.y), 9, 0, 7); x.lineWidth = 3; x.strokeStyle = err; x.stroke(); if (!un) bolla(s, ["Non raggiungibile entro la fine max: " + s.nome], err); } } } }
  if (mpVis.pre) for (const p of mpPrestTurno(MP.tratte || [])) bolla(p, p.righe, err);
  if (mpVis.ora) for (const [s, r] of mpOrari(MP.tratte || [])) bolla(s, r, C.ink); }
/* RAGGIO D'AZIONE A TEMPO (Mappa turno). (23/12, Cesare) Si parte da un punto qualsiasi del percorso del turno, scelto toccando la mappa, all'ora in cui ci passi
   (orari effettivi se ci sono, stimati se l'attività è in corso, altrimenti programmati); senza punto, dalla posizione stimata adesso. Da lì si va verso la fine servizio lungo i treni che restano,
   soste comprese: un treno non parte prima del suo orario. Fasce ogni 60 minuti con i tempi medi delle linee preferite (almeno 5 viaggi nel senso di marcia); dove si supera la fine servizio massima, segno rosso. */
function mpProietta(pts, x, y){ let b = null, cum = 0; for (let i = 2; i < pts.length; i += 2) { const ax = pts[i-2], ay = pts[i-1], dx = pts[i] - ax, dy = pts[i+1] - ay, l2 = dx*dx + dy*dy, l = Math.sqrt(l2), u = l2 ? Math.max(0, Math.min(1, ((x - ax)*dx + (y - ay)*dy)/l2)) : 0, px = ax + u*dx, py = ay + u*dy, d = Math.hypot(px - x, py - y);
    if (!b || d < b.d) b = {d, x:px, y:py, i:i/2 - 1, m:cum + u*l}; cum += l; } if (b) b.f = cum ? b.m/cum : 0; return b; }
function mpOraPasso(a, f){ const i = D(a.inizio); let t0 = i, t1 = null, come = "effettivo";
  if (i && a.stato === "fatta" && a.fine) t1 = D(a.fine);
  else if (i) { const st = stima(a, new Date()); come = "stimato"; t1 = new Date(i.getTime() + (st && st.rem != null ? st.el + st.rem : +a.dur || 0)*60000); }
  else { t0 = D(a.p_ini); t1 = fineProg(a); come = "programmato"; }
  return t0 && t1 ? {t:t0.getTime() + f*(t1 - t0), come} : null; }
/* tocco sul percorso: sceglie il punto. Dove il turno passa più volte, un altro tocco nello stesso posto prende il passaggio dopo */
function mpTisoTocca(wx, wy, tol){ let C = []; for (const t of MP.tratte || []) if (t.pts && t.pts.length >= 4) { const q = mpProietta(t.pts, wx, wy); if (q.d < tol) C.push({t, q}); } if (!C.length) return false;
  const dm = Math.min(...C.map(c=>c.q.d)), P = MP.tisoP; C = C.filter(c=>c.q.d <= dm + tol*.4).sort((p, q)=>p.t.idx - q.t.idx);
  const j = P && P.k === MP.turno && Math.hypot(P.x - wx, P.y - wy) < tol*1.5 ? C.findIndex(c=>c.t.idx === P.idx) : -1, c = j >= 0 ? C[(j + 1) % C.length] : C.find(c=>c.t.a.stato !== "fatta") || C[0];
  MP.tisoP = {k:MP.turno, idx:c.t.idx, x:c.q.x, y:c.q.y, n:C.length, j:C.indexOf(c) + 1}; MP.tisoR = null; MP.sel = null; MP.selL = null; mpInfo(); mpRidisegna(); return true; }
/* da dove si parte: {t, q} tratta e punto, idx = posto dell'attività nel turno, T0 = ora */
function mpTisoDa(){ const T = MP.tratte || [], P = MP.tisoP, ora = Date.now();
  if (P && P.k === MP.turno) { const t = T.find(t=>t.idx === P.idx && t.pts); if (t) { const q = mpProietta(t.pts, P.x, P.y), o = mpOraPasso(t.a, q.f); return {t, q, idx:t.idx, T0:o && o.t, come:o && o.come, scelto:true, n:P.n, j:P.j}; } MP.tisoP = null; }
  const g = mpPosOra(); if (!g) return null;
  if (g.f !== "stima") { let b = null; for (const t of T) if (t.pts && t.a.stato !== "fatta") { const q = mpProietta(t.pts, g.x, g.y); if (!b || q.d < b.q.d) b = {t, q}; } /* solo in Simulazione: posizione finta */
    return b && b.q.d*Math.cos(g.lat*Math.PI/180) <= 1500 ? {...b, idx:b.t.idx, T0:ora} : {err:"Non sei sul percorso che resta da fare."}; }
  const seq = mpSeqDi(MP.turno); let i = seq.findIndex(a=>a.stato === "corso"); const t = i >= 0 ? T.find(t=>t.idx === i && t.pts) : null; if (t) return {t, q:mpProietta(t.pts, g.x, g.y), idx:i, T0:ora};
  let resto = 0; if (i >= 0) { const st = stima(seq[i], new Date()); resto = st && st.rem || 0; } else for (i = seq.length - 1; i > 0 && seq[i].stato !== "fatta"; i--);
  return {t:null, q:{x:g.x, y:g.y}, idx:i, T0:ora, resto}; }
function mpTisoDice(t, togli){ const h = $("mpTisoH"); if (!h) return; h.hidden = !t; const k = t + (togli ? "|x" : ""); if (h.dataset.k === k) return; h.dataset.k = k; h.textContent = t || "";
  if (togli) { const b = document.createElement("button"); b.type = "button"; b.className = "lk"; b.textContent = "Togli il punto"; b.addEventListener("click", ()=>{ MP.tisoP = null; MP.tisoR = null; mpRidisegna(); }); h.append(" ", b); } }
function mpTiso(){ if (!MP.turno || !mpVis.tiso || $("mpTisoC").parentNode.hidden) { MP.tisoR = null; return null; }
  const T = MP.tratte || [], P = MP.tisoP && MP.tisoP.k === MP.turno ? MP.tisoP : null, ch = MP.turno + "|" + T.map(t=>t.idx + ":" + (t.pts ? t.pts.length : 0) + t.a.stato).join(",") + "|" + (MP.linP ? MP.linP.ch.length : 0) + "|" + (P ? P.idx + ":" + P.x + "," + P.y : "");
  const g = P ? null : mpPosOra(), P0 = MP.tisoR; if (P0 && P0.ch === ch && Math.abs(Date.now() - P0.t) < 120000 && (P || (g && P0.gx != null && Math.hypot(P0.gx - g.x, P0.gy - g.y)*Math.cos(g.lat*Math.PI/180) < 1000))) return P0;
  const R = MP.tisoR = {ch, gx:g ? g.x : null, gy:g ? g.y : null, t:Date.now(), seg:[], cross:[], fm:null, p:null}, da = mpTisoDa();
  if (!da) { R.err = "Tocca un punto del percorso: il raggio d'azione parte da lì, all'ora in cui ci passi."; mpTisoDice(R.err); return R; }
  if (da.err) { R.err = da.err; mpTisoDice(da.err + " Tocca un punto del percorso per partire da lì."); return R; }
  let testa = "Dalla posizione stimata adesso. Tocca un punto del percorso per partire da lì."; if (g && g.f !== "stima") testa = "Dalla posizione di adesso. Tocca un punto del percorso per partire da lì.";
  if (da.scelto) { const s = mpLocPref(da.q.x, da.q.y), nome = nomeDi(da.t.a); R.p = {x:da.q.x, y:da.q.y, righe:[nome, ...(da.T0 ? [mpHM(new Date(da.T0))] : []), ...(da.n > 1 ? ["passaggio " + da.j + " di " + da.n] : [])]};
    testa = "Da qui: " + nome + (s ? ", vicino a " + s.nome : "") + (da.T0 ? ", ore " + mpHM(new Date(da.T0)) + " (" + da.come + ")" : "") + "." + (da.n > 1 ? " Qui passi " + da.n + " volte: tocca di nuovo per il passaggio dopo." : ""); }
  const male = t => { R.err = t; mpTisoDice(testa + " " + t, da.scelto); return R; };
  if (!da.T0) return male("Questa attività non ha gli orari.");
  const TR = T.filter(t=>t.g === "treno" && t.pts && t.pts.length >= 4 && (t.idx > da.idx || t === da.t)); if (!TR.length) return male("Da qui a fine servizio non ci sono treni.");
  const seq = mpSeqDi(MP.turno), min = a => a.stato === "fatta" && a.inizio && a.fine ? (D(a.fine) - D(a.inizio))/60000 : +a.dur || 0, somma = (i, j) => seq.slice(i, j).reduce((s, a)=>s + min(a), 0);
  const G = mpLineeMappa().map(gg=>{ const l = gg.linee[0], cel = new Map(); for (let i = 0; i < gg.pts.length; i += 2) cel.set(Math.floor(gg.pts[i]/MP_CEL) + "," + Math.floor(gg.pts[i+1]/MP_CEL), i/2); return {l, cel, km:gg.km, mA:mpTempiMedia(l, false), mR:mpTempiMedia(l, true)}; }).filter(o=>o.km > 0);
  let tm = da.resto || 0, nota = 0, prima = da.idx; if (da.t && da.t.g !== "treno") { const f = mpOraPasso(da.t.a, 1); tm = f ? Math.max(0, (f.t - da.T0)/60000) : 0; }
  for (const t of TR) { let pts = t.pts, prevRov = null; const rf = t.km && +t.a.dur ? +t.a.dur/(t.km*1000) : 1/1000; /* senza tempi: la media del programmato */
    if (t === da.t) pts = [da.q.x, da.q.y, ...pts.slice(2*da.q.i + 2)];
    else { const o = iniDi(t.a), v = tm + somma(prima + 1, t.idx), via = o ? Math.max(v, (o.getTime() - da.T0)/60000) : v; if (Math.floor(via/60) > Math.floor(tm/60)) R.cross.push({x:pts[0], y:pts[1], h:Math.floor(via/60)}); tm = via; } /* sosta */
    prima = t.idx;
    for (let i = 2; i < pts.length; i += 2) { const ax = pts[i-2], ay = pts[i-1], bx = pts[i], by = pts[i+1], m = Math.hypot(bx - ax, by - ay) * Math.cos(mpLat(ay)*Math.PI/180); if (!m) continue;
      const ca = Math.floor(ax/MP_CEL) + "," + Math.floor(ay/MP_CEL), cb = Math.floor(bx/MP_CEL) + "," + Math.floor(by/MP_CEL); let r = null;
      for (const o of G) { const ia = o.cel.get(ca), ib = o.cel.get(cb); if (ia == null || ib == null) continue; const rov = ia === ib ? prevRov : ib < ia; prevRov = rov; const med = rov ? o.mR : o.mA; if (med == null) continue; r = med/(o.km*1000); break; }
      const t0 = tm; tm += m * (r != null ? r : rf); if (r != null) nota++; R.seg.push({ax, ay, bx, by, t0, t1:tm, ok:r != null});
      for (let hh = Math.floor(t0/60) + 1; hh*60 <= tm; hh++) { const u = (hh*60 - t0)/(tm - t0); R.cross.push({x:ax + (bx - ax)*u, y:ay + (by - ay)*u, h:hh}); } } }
  if (!nota) return male("Sul percorso che resta non ci sono linee preferite con almeno 5 tempi di percorrenza.");
  /* fine servizio massima, meno le attività dopo l'ultimo treno */
  try { if (S && S.data === MP.turno) { const LM = limiti(); if (LM && LM.fine_max) { const lim = (LM.fine_max - da.T0)/60000 - somma(prima + 1);
        if (lim < tm) { const sg = R.seg.find(s=>s.t1 >= lim) || R.seg[0]; if (sg) { const u = sg.t1 > sg.t0 ? Math.max(0, Math.min(1, (lim - sg.t0)/(sg.t1 - sg.t0))) : 0, fx = sg.ax + (sg.bx - sg.ax)*u, fy = sg.ay + (sg.by - sg.ay)*u;
            let loc = null; const j = R.seg.indexOf(sg); for (let k = j; k < R.seg.length && !loc; k++) { const s2 = R.seg[k]; for (const s of MP.rete.S) { if (s.poi || (s.t !== 0 && s.t !== 2 && s.t !== 4)) continue; if (Math.abs(s.x - s2.bx) < 300 && Math.abs(s.y - s2.by) < 300 && Math.hypot(s.x - s2.bx, s.y - s2.by) < 300) { loc = s; break; } } }
            R.fm = {x:fx, y:fy, ora:LM.fine_max, loc}; } } } } } catch(e) { console.warn("fine max", e); }
  mpTisoDice(testa, da.scelto); return R; }
function mpTisoDisegna(x, X, Y, C){ const R = mpTiso(); if (!R || R.err) return; const col = mpVar("--c-treno");
  x.save(); x.lineCap = "round"; x.lineJoin = "round";
  for (const s of R.seg) { const b = Math.floor(s.t0/60); x.beginPath(); x.moveTo(X(s.ax), Y(s.ay)); x.lineTo(X(s.bx), Y(s.by)); x.lineWidth = 18;
    if (s.ok) { x.globalAlpha = Math.max(.15, .7 - b*.12); x.strokeStyle = col; } else { x.globalAlpha = .5; x.strokeStyle = C.line; } x.stroke(); }
  x.restore(); x.globalAlpha = 1; }
// TEMPI DI PERCORRENZA: ogni linea tiene gli ultimi 5 tempi per senso (l.tempi da → a, l.tempiR a → da: [{d, min, k}]) dei treni conclusi che la percorrono per intero;
// se un treno percorre più linee intere di fila, il suo tempo si divide tra le linee in proporzione ai km.
let mpTempiT = 0;
function mpTempiAggiorna(forza){ try { if (!MP.rete || (!forza && frOraVera() - mpTempiT < 600000)) return; mpTempiT = frOraVera(); const o = mpImp(); if (!mpLineeVere(o).length) return; const G = mpLineeMappa(); let cambia = false;
    const d0 = new Date(oggi() + "T12:00:00");
    for (const l of mpLineeVere(o)) for (const c of ["tempi", "tempiR"]) if ((l[c] || []).length) { const p = JSON.stringify(l[c]), v = mpTempiValuta(l[c].filter(t=>t.d >= pvAzz(l.id).slice(0, 10))); if (JSON.stringify(v) !== p) { l[c] = v; cambia = true; } }
    for (let n = 120; n >= 0; n--) { const dk = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() - n, 12), k = dk.getFullYear() + "-" + pad(dk.getMonth() + 1) + "-" + pad(dk.getDate());
      for (const kk of [k, id2(k)]) { if (mpFonte(kk).f !== "s") continue;
        for (const t of mpTratte(kk)) { const a = t.a; if (t.g !== "treno" || !t.pts || a.stato !== "fatta" || !a.inizio || !a.fine || !t.km) continue;
          const min = (D(a.fine) - D(a.inizio))/60000 - (a.fermo || 0); if (!(min > 0)) continue; const cel = mpCelle(t.pts, new Set()), ch = kk + "#" + (a.u || t.idx);
          for (const g of G) { const v = mpIntera(g, t.pts, cel); if (!v) continue; const l0 = g.linee[0], ll = o.linee.find(x=>x === l0 || (l0.id && x.id === l0.id) || (!l0.id && mpChiaveLinea(x) === mpChiaveLinea(l0))); if (!ll) continue;
            if (D(a.fine) <= D(pvAzz(ll.id) || 0)) continue; const campo = v.rov ? "tempiR" : "tempi", E = ll[campo] || []; if (E.some(e=>e.k === ch) || (E.length >= 5 && E.every(e=>e.d >= k))) continue; const pr = JSON.stringify(E);
            ll[campo] = mpTempiAgg(E, {d:k, min:Math.max(1, Math.round(min * Math.min(1, g.km/t.km))), k:ch}); if (JSON.stringify(ll[campo]) !== pr) cambia = true; } } } }
    if (cambia) { mpSalvaImpL(o); MP.linP = null; } } catch(e) { console.warn("tempi linee", e); } }
// ARRIVO PREVISTO con i tempi medi delle linee (dopo 5 viaggi): partenza effettiva + medie delle linee del percorso; i pezzi fuori dalle linee con la stessa media al km
const mpTLCache = new Map();
function mpTempoLinee(c){ if (!MP.rete || gruppo(c.tipo) !== "treno" || !c.da || !c.a) return null;
  const ch = mpChiaveTratta(c) + "|" + mpLinChiave(c); if (mpTLCache.has(ch)) return mpTLCache.get(ch); let ris = null;
  try { const A = mpTrova(c.da), B = mpTrova(c.a), V = (c.via || []).map(mpTrova);
    const p = A && B && !V.some(v=>!v) ? mpLinPerc(c, [A.s, ...V.map(v=>v.s), B.s]) : null;
    if (p && p.km >= 1) { const cel = mpCelle(p.pts, new Set()); let min = 0, km = 0, manca = false;
      for (const g of mpLineeMappa()) { const v = mpIntera(g, p.pts, cel); if (!v) continue; const m = mpTempiMedia(g.linee[0], v.rov); if (m == null) { manca = true; break; } min += m; km += g.km; }
      if (!manca && km >= .5*p.km) { if (p.km > km) min += (p.km - km) * min/km; ris = {min:Math.max(1, Math.round(min)), vel:{v:p.km/min*60, n:5, km:p.km, min, linee:true}}; } } } catch(e) { ris = null; }
  mpTLCache.set(ch, ris); if (mpTLCache.size > 200) mpTLCache.clear(); return ris; }

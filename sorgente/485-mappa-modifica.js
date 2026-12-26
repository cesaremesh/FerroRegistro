// ===== (21/12, Cesare) VISTA METRO, MAPPA DI MODIFICA, MIRINO CON AGGANCIO, INSTRADAMENTI CON NOME, LOCALITÀ, ESPORTA CON SPUNTE =====
const MP_ZMAX = 5; /* zoom massimo: circa 15 cm per pixel (prima 0,5: 1,4 m per pixel) */
const mpNomeAuto = l => (l.da || "") + " → " + (l.a || ""); /* (22/12, Cesare) nome automatico: origine → destinazione, finché non ne scrivi uno tuo */
const mpNomeK = l => l && l.nome ? l.nome : mpNomeAuto(l);
const mpNomeTuo = (v, l) => { v = String(v || "").trim(); return v && v !== mpNomeAuto(l) ? v : ""; };
/* località: un tuo punto ha la sua (p.loc, scritta o la stazione più vicina); una stazione è la località di sé stessa */
/* la località più vicina: prima una preferita entro 3 km (es. lo scalo dove lavori), altrimenti la stazione più vicina */
function mpLocPref(x, y){ let b = null, bd = 3000/Math.cos(mpLat(y)*Math.PI/180); for (const s of MP.rete.S) { if (s.poi || !MP.pref.has(s.nome)) continue; const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; b = s; } } return b || mpLocVicina(x, y); }
function mpLocDiS(s, o){ if (!s) return null; if (!s.poi) return s.nome; const p = ((o || mpImp()).poi || []).find(p=>(s.pid && p.id === s.pid) || p.nome === s.nome); if (p && p.loc) return p.loc; const v = mpLocPref(s.x, s.y); return v ? v.nome : null; }
function mpKLoc(l, o){ return [l.locDa || mpLocDiS(mpRisolvi(l.da, l.daRif), o), l.locA || mpLocDiS(mpRisolvi(l.a, l.aRif), o)]; }
function mpPoiLoc(p){ if (p.loc) return p.loc; if (!MP.rete || p.x == null) return null; const v = mpLocPref(p.x, p.y); return v ? v.nome : null; }

/* AGGANCIO: stazione o punto vicino, altrimenti il binario più vicino, altrimenti dove sei */
function mpAggancia(wx, wy, tol, salta){ const R = MP.rete; let b = null, bd = tol;
  for (const s of R.S) { if (s === salta) continue; const d = Math.hypot(s.x - wx, s.y - wy); if (d < bd) { bd = d; b = {x:s.x, y:s.y, k:s.poi ? "punto" : "stazione", s}; } }
  if (b) return b; bd = tol;
  for (const e of R.E) { if (e.x1 < wx - tol || e.x0 > wx + tol || e.y1 < wy - tol || e.y0 > wy + tol) continue;
    for (let h = 1; h < e.n; h++) { const a = e.o + h - 1, ax = R.P[2*a], ay = R.P[2*a+1], dx = R.P[2*a+2] - ax, dy = R.P[2*a+3] - ay, l2 = dx*dx + dy*dy, u = l2 ? Math.max(0, Math.min(1, ((wx - ax)*dx + (wy - ay)*dy)/l2)) : 0, px = ax + u*dx, py = ay + u*dy, d = Math.hypot(px - wx, py - wy);
      if (d < bd) { bd = d; b = {x:px, y:py, k:"binario"}; } } }
  return b || {x:wx, y:wy, k:""}; }
/* MIRINO fisso al centro: il punto nuovo (o spostato) sta sotto il mirino, il dito non lo copre */
function mpMirino(x, X, Y, W, H, C){ const P = MP.poiNuovo, V = MP.vista; if (!P || !P.mir) return;
  const g = mpAggancia(V.cx, V.cy, 16/V.s, P.mod); P.x = g.x; P.y = g.y; P.ag = g.k;
  const cx = W/2, cy = H/2, col = g.k ? C.acc : C.ink, croce = () => { x.beginPath(); x.moveTo(cx - 24, cy); x.lineTo(cx - 8, cy); x.moveTo(cx + 8, cy); x.lineTo(cx + 24, cy); x.moveTo(cx, cy - 24); x.lineTo(cx, cy - 8); x.moveTo(cx, cy + 8); x.lineTo(cx, cy + 24); x.stroke(); };
  x.save(); x.lineCap = "round"; x.lineWidth = 5; x.strokeStyle = C.bg; croce(); x.lineWidth = 2; x.strokeStyle = col; croce();
  if (g.k) { x.setLineDash([3, 3]); x.beginPath(); x.moveTo(cx, cy); x.lineTo(X(g.x), Y(g.y)); x.stroke(); x.setLineDash([]); }
  x.restore(); const t = $("mpAgT"); if (t) { const tx = g.k ? "Agganciato " + (g.k === "binario" ? "al binario" : g.k === "stazione" ? "alla stazione " + g.s.nome : "al punto " + g.s.nome) + "." : "Libero: sposta la mappa sotto il mirino."; if (t.textContent !== tx) t.textContent = tx; } }

/* VISTA METRO della conoscenza linea: dove le linee preferite si uniscono o si separano, una capsula che prende tutte le linee affiancate */
function mpNodiMetro(LP){ if (LP.nodi) return LP.nodi; const C = [];
  for (const g of LP) { if (!g.vic || !g.vic.length) continue; const key = L => L.map(u=>LP.indexOf(u)).sort((a, b)=>a - b).join(",");
    /* tratti con lo stesso gruppo di linee affiancate; i pezzi sotto 400 m si uniscono ai vicini (piccole differenze di disegno) */
    const run = []; for (let k = 0; k < g.vic.length; k++) { const kk = key(g.vic[k]), m = Math.hypot(g.pts[2*k+2] - g.pts[2*k], g.pts[2*k+3] - g.pts[2*k+1]) * Math.cos(mpLat(g.pts[2*k+1])*Math.PI/180);
      const r = run[run.length - 1]; if (r && r.k === kk) { r.b = k; r.m += m; } else run.push({k:kk, a:k, b:k, m, L:g.vic[k]}); }
    for (let i = 0; i < run.length; i++) if (run.length > 1 && run[i].m < 400) { const j = i > 0 ? i - 1 : i + 1; run[j].a = Math.min(run[j].a, run[i].a); run[j].b = Math.max(run[j].b, run[i].b); run[j].m += run[i].m; run.splice(i, 1); i = -1; }
    for (let i = 0; i < run.length; i++) { const r = run[i]; if (i > 0 && run[i-1].k === r.k) { run[i-1].b = r.b; run[i-1].m += r.m; run.splice(i, 1); i--; } }
    for (let i = 1; i < run.length; i++) { const p = run[i-1], q = run[i], L = p.L.length >= q.L.length ? p.L : q.L; if (L.length < 2) continue;
      const j = q.a, sg = p.L.length >= q.L.length ? p.b : q.a; C.push({x:g.pts[2*j], y:g.pts[2*j+1], n:L.length, ang:Math.atan2(g.pts[2*sg+3] - g.pts[2*sg+1], g.pts[2*sg+2] - g.pts[2*sg])}); } }
  /* più nodi vicini (entro 1,5 km) sono lo stesso: resta quello con più linee */
  C.sort((a, b)=>b.n - a.n); const N = []; for (const c of C) { const lim = 1500/Math.cos(mpLat(c.y)*Math.PI/180); if (N.some(n=>Math.hypot(n.x - c.x, n.y - c.y) < lim)) continue; N.push(c); }
  /* nome: la stazione più vicina sulle linee */
  const S = [...(LP.staz || [])]; for (const n of N) { let b = null, bd = 2500/Math.cos(mpLat(n.y)*Math.PI/180); for (const s of S) { const d = Math.hypot(s.x - n.x, s.y - n.y); if (d < bd) { bd = d; b = s; } } n.s = b; }
  const vis = new Set(), U = N.filter(n=>{ if (!n.s) return true; if (vis.has(n.s)) return false; vis.add(n.s); return true; }); /* una capsula per stazione */
  LP.nodi = U; return U; }
function mpCapsula(x, cx, cy, ang, n, C){ const len = (n - 1)*6 + 14, w = 14; x.save(); x.translate(cx, cy); x.rotate(-ang); x.beginPath();
  if (x.roundRect) x.roundRect(-w/2, -len/2, w, len, w/2); else x.rect(-w/2, -len/2, w, len); x.fillStyle = C.ink; x.fill(); x.lineWidth = 2.5; x.strokeStyle = C.bg; x.stroke(); x.restore(); }

/* MAPPA TURNO: spostamenti, manovre e camminamenti salvati solo se li usa il turno (stessi estremi, in un senso o nell'altro, o instradamento scelto) */
function mpKTurno(kind){ const v = mpKMappa(kind); if (!MP.turno) return v; const cp = new Set(), ids = new Set();
  for (const t of MP.tratte || []) { if (t.fermo) continue; if (t.a && t.a.manRif && t.a.manRif.id) ids.add(t.a.manRif.id); if (t.A && t.B) { cp.add(t.A.s.nome + ">" + t.B.s.nome); cp.add(t.B.s.nome + ">" + t.A.s.nome); } }
  return v.filter(g=>{ if (g.l.id && ids.has(g.l.id)) return true; const a = mpRisolvi(g.l.da, g.l.daRif), b = mpRisolvi(g.l.a, g.l.aRif); return !!(a && b && cp.has(a.nome + ">" + b.nome)); }); }

/* INSTRADAMENTO nell'attività Manovra: l'elenco di quelli salvati per la località dell'attività */
let mpIsTutti = false;
function mpIsRiempi(a){ if (a) mpIsTutti = false; const r = $("rIs"), se = $("fIs"); if (!r || !se) return; const o = mpImp(), kind = mpTipoK($("fT").value), L = kind ? mpVersi(kind, (o[kind] || []).filter(l=>l && l.id)) : [], sp = kind === "spostamenti";
  r.hidden = !L.length; if (r.hidden) return;
  { const lb = r.querySelector("label"); if (lb) lb.textContent = kind === "manovre" ? "Instradamento di manovra" : kind === "camminamenti" ? "Camminamento" : "Spostamento"; }
  const scelto = a !== undefined ? mpRifVal(a && a.manRif) : se.value;
  /* (22/12, Cesare) solo quelli che toccano la località dove è finita l'attività precedente (o quella scritta in Da); senza attività prima, tutti */
  let V = L, altri = 0; if (MP.rete) { const pr = mpLocPrec(S.seq, sel), dv = $("fDa").value.trim(), sd = dv ? mpRisolvi(dv, null) || (mpTrova(dv) || {}).s : null, LO = new Set([pr && pr.loc, pr && sd && mpLocDiS(sd, o)].filter(Boolean));
    if (LO.size && !mpIsTutti) { V = L.filter(l=>(sp ? LO.has(mpKLoc(l, o)[0]) : mpKLoc(l, o).some(x=>LO.has(x))) || mpKVal(l) === scelto); /* (22/12, Cesare) gli spostamenti nel verso che parte da qui */ altri = L.length - V.length; } }
  else mpCarica().then(()=>{ if (!$("rIs").hidden) mpIsRiempi(); }).catch(()=>{});
  se.textContent = ""; const o0 = document.createElement("option"); o0.value = ""; o0.textContent = "Nessuno: scrivo Da e A"; se.append(o0);
  for (const l of V) { const op = document.createElement("option"); op.value = mpKVal(l); op.textContent = mpNomeK(l) + (l.nome ? " · " + mpNomeAuto(l) : "") + (l.min ? " · " + l.min + " min" : ""); se.append(op); }
  if (altri) { const op = document.createElement("option"); op.value = "*"; op.textContent = (sp ? "Mostra anche gli altri spostamenti (" : "Mostra anche le altre località (") + altri + ")"; se.append(op); }
  se.value = V.some(l=>mpKVal(l) === scelto) ? scelto : ""; }
{ const se = $("fIs"); if (se) se.addEventListener("change", ()=>{ if (se.value === "*") { mpIsTutti = true; mpIsRiempi(null); return; } const k = mpTipoK($("fT").value), l = k && mpKTrova(k, se.value); if (!l) return; $("fDa").value = l.da; $("fA").value = l.a;
    if (l.min) { const d = $("fD"); if (!d.value || +d.value === durDef($("fT").value)) d.value = l.min; } /* (21/12, Cesare) la durata standard va nella durata prevista */ try { mpLocSpia(); } catch(e) {} });
  $("fT").addEventListener("change", ()=>mpIsRiempi());
  for (const id of ["fDa", "fA"]) $(id).addEventListener("change", ()=>{ if (!$("rIs").hidden) mpIsRiempi(); }); }

/* MAPPA DI MODIFICA: strumenti, Annulla/Ripeti a più passi, maniglie, strati, righello */
MP.edStr = {bin:true, staz:true, poi:true, altri:false};
const mpEdFoto = D => ({p:D.punti.slice(), a:(D.agg || []).slice(), t:(D.tr || []).slice(), r:!!D.retta});
function mpEdPush(){ const D = MP.dis; if (!D) return; (D.st || (D.st = [])).push(mpEdFoto(D)); if (D.st.length > 80) D.st.shift(); D.rs = []; D.mod = true; }
function mpEdRipri(da, a){ const D = MP.dis; if (D && D.ed) return mpEdImpRipri(da, a); if (!D || !(D[da] || []).length) return; (D[a] || (D[a] = [])).push(mpEdFoto(D)); const s = D[da].pop(); D.punti = s.p; D.agg = s.a; D.tr = s.t; D.retta = s.r; D.mod = true; mpDisCalcola(); }
function mpEdBarra(){ const D = MP.dis, T = $("mpEdT"), Sx = $("mpEdS"), N = $("mpEdN"); if (!D || !T) return;
  const kind = D.linea ? D.linea.kind || "linee" : D.kind, tl = D.tool || "perc"; T.textContent = "";
  const tasto = (t, on, f) => { const b = document.createElement("button"); b.type = "button"; b.className = "sm" + (on ? " on" : ""); if (on != null) b.setAttribute("aria-pressed", String(!!on)); b.textContent = t; b.addEventListener("click", f); T.append(b); return b; };
  if (D.ed) { /* (21/12, Cesare) editor della mappa: punti, binari, righello */
    for (const [k, t] of [["sel", "Seleziona"], ["punto", "Punto"], ["sposta", "Sposta"], ["bin", "Binario"], ["rig", "Righello"]]) tasto(t, k === "punto" ? !!(MP.poiNuovo && !MP.poiNuovo.mod) : tl === k && !(MP.poiNuovo && !MP.poiNuovo.mod), ()=>{
      D.tool = k === "punto" ? "sel" : k; D.rig = null; D.bin = []; MP.selB = null; MP.sel = null; MP.poiNuovo = null;
      if (k === "punto") { const V = MP.vista; MP.poiNuovo = {x:V.cx, y:V.cy, mir:true}; setTimeout(()=>$("mpSel").scrollIntoView({block:"nearest", behavior:"smooth"}), 60); } mpInfo(); mpDisTesto(); mpRidisegna(); });
    if (tl === "bin") { tasto("Togli l'ultimo", null, ()=>{ if ((D.bin || []).length) { D.bin.pop(); mpDisTesto(); mpRidisegna(); } }).disabled = !(D.bin || []).length; tasto("Salva il binario", null, mpBinSalva).disabled = !mpBinValido(D.bin); } }
  else { /* (21/12, Cesare) ridisegna: solo i comandi del tipo */
    if (D.att && kind) mpEdSceltaStd(T, kind);
    const bin = D.g !== "auto" && D.g !== "cam" && kind !== "linee" && kind !== "camminamenti" && kind !== "spostamenti";
    if (bin && (D.retta || (D.punti.length >= 2 && !mpTrattaPunti(D.punti)))) tasto("Linea d'aria", D.retta, ()=>{ mpEdPush(); D.retta = !D.retta; mpDisCalcola(); }); }
  T.hidden = !T.children.length;
  Sx.textContent = ""; const se = document.createElement("span"); se.className = "u"; se.textContent = "Strati"; Sx.append(se);
  for (const [k, t] of [["bin", "Binari"], ["staz", "Stazioni"], ["poi", "Punti"], ...(D.ed ? [] : [["altri", D.linea ? "Altri elementi" : "Altre tratte"]])]) { const l = document.createElement("label"), c = document.createElement("input"); c.type = "checkbox"; c.checked = k === "altri" && !D.linea ? MP.edStr.altriT !== false : !!MP.edStr[k];
    c.addEventListener("change", ()=>{ if (k === "altri" && !D.linea) MP.edStr.altriT = c.checked; else MP.edStr[k] = c.checked; mpRidisegna(); }); l.append(c, " " + t); Sx.append(l); }
  N.textContent = ""; N.hidden = !(D.linea && kind !== "linee");
  if (!N.hidden) { const lb = document.createElement("label"); lb.htmlFor = "mpEdNm"; lb.textContent = "Nome"; const i = document.createElement("input"); i.id = "mpEdNm"; i.maxLength = 60; i.autocomplete = "off"; i.placeholder = kind === "manovre" ? "Es. Sgancio e deposito" : kind === "camminamenti" ? "Es. Dal deposito al fascio" : "Es. Auto per il deposito"; i.value = D.nomeK != null ? D.nomeK : "";
    i.addEventListener("input", ()=>{ D.nomeK = i.value; D.mod = true; }); N.append(lb, i); }
  $("mpDbU").disabled = !(D.st || []).length; $("mpDbR").disabled = !(D.rs || []).length; }
function mpEdDisegna(x, X, Y, C){ const D = MP.dis; if (!D) return;
  if (D.drag && D.drag.sx != null) { const P = D.punti, i = D.drag.i; x.save(); x.setLineDash([6, 5]); x.strokeStyle = C.acc; x.lineWidth = 2; x.beginPath();
    if (i > 0) { x.moveTo(X(P[i-1].x), Y(P[i-1].y)); x.lineTo(D.drag.sx, D.drag.sy); } if (i < P.length - 1) { x.moveTo(D.drag.sx, D.drag.sy); x.lineTo(X(P[i+1].x), Y(P[i+1].y)); } x.stroke(); x.setLineDash([]);
    x.beginPath(); x.arc(D.drag.sx, D.drag.sy, 11, 0, 7); x.lineWidth = 3; x.stroke(); x.restore(); }
  if (D.rig && D.rig.length) { const R = D.rig; x.save(); x.strokeStyle = C.acc; x.fillStyle = C.acc; x.lineWidth = 2.5;
    if (R.length === 2) { x.beginPath(); x.moveTo(X(R[0].x), Y(R[0].y)); x.lineTo(X(R[1].x), Y(R[1].y)); x.stroke(); }
    for (const p of R) { x.beginPath(); x.arc(X(p.x), Y(p.y), 5, 0, 7); x.fill(); }
    if (R.length === 2) { const t = mpRigTesto(R), mx = (X(R[0].x) + X(R[1].x))/2, my = (Y(R[0].y) + Y(R[1].y))/2 - 10; x.font = "600 16px " + mpVar("--f-tit"); x.textAlign = "center"; x.lineWidth = 4; x.strokeStyle = C.bg; x.strokeText(t, mx, my); x.fillText(t, mx, my); x.textAlign = "start"; }
    x.restore(); } }
function mpRigTesto(R){ const m = Math.hypot(R[1].x - R[0].x, R[1].y - R[0].y) * Math.cos(mpLat((R[0].y + R[1].y)/2)*Math.PI/180); return m < 1000 ? Math.round(m) + " m" : mpKm(m/1000); }
/* altri elementi sotto il disegno, in grigio: linee preferite, manovre, camminamenti, spostamenti (o le altre tratte del turno) */
function mpEdAltri(x, X, Y, C){ const D = MP.dis; if (!D) return; x.save(); x.globalAlpha = .55; x.lineCap = "round"; x.lineJoin = "round";
  const tira = (pts, lw, col, dash) => { x.beginPath(); for (let i = 0; i < pts.length; i += 2) { const px = X(pts[i]), py = Y(pts[i+1]); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.strokeStyle = col; x.lineWidth = lw; x.setLineDash(dash || []); x.stroke(); x.setLineDash([]); };
  if (D.linea) { if (MP.edStr.altri) { for (const g of mpLineeMappa()) tira(g.pts, 5, C.mut); for (const k of ["manovre", "camminamenti", "spostamenti"]) for (const g of mpKMappa(k)) if (!(D.linea.kind === k && g.i === D.linea.i)) tira(g.pts, 3, C.mut, g.aria || k !== "manovre" ? [6, 5] : null); } }
  else if (MP.edStr.altriT !== false) { x.globalAlpha = .7; for (const t of MP.tratte || []) if (t.pts && t.idx !== D.idx) tira(t.pts, 4, mpCol(t.col || MP_GR[t.g]), t.retta ? [6, 5] : null); }
  x.restore(); }


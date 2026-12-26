/* (22/12, Cesare) LINEE PREFERITE ATTRAVERSATE da un treno, trovate da sole: per intero oppure in parte (almeno 2 km in comune) */
function mpLineeDi(t){ if (!t.pts || t.retta || !["treno", "scorta", "vettura"].includes(t.g)) return []; const cel = mpCelle(t.pts, new Set()), out = [];
  for (const g of mpLineeMappa()) { const v = mpIntera(g, t.pts, cel), P = []; let com = 0; const cl = Math.cos(mpLat(g.pts[1])*Math.PI/180);
    for (let i = 2; i < g.pts.length; i += 2) { const mx = (g.pts[i] + g.pts[i-2])/2, my = (g.pts[i+1] + g.pts[i-1])/2; if (!cel.has(Math.floor(mx/MP_CEL) + "," + Math.floor(my/MP_CEL))) continue; com += Math.hypot(g.pts[i] - g.pts[i-2], g.pts[i+1] - g.pts[i-1])*cl/1000; P.push(i); }
    if (!v && com < Math.min(2, g.km/2)) continue; const a = P[0], b = P[P.length - 1], ia = a != null ? mpVicinoPts(t.pts, g.pts[a], g.pts[a+1]).i : 0, ib = b != null ? mpVicinoPts(t.pts, g.pts[b], g.pts[b+1]).i : 0;
    out.push({g, l:g.linee[0], rov:v ? v.rov : ib < ia, intera:!!v, km:v ? g.km : Math.min(com, g.km), tot:g.km, pct:v ? 1 : Math.min(.99, com/g.km), pos:Math.min(ia, ib)}); }
  return out.sort((p, q)=>q.pct - p.pct || p.pos - q.pos); } /* (22/12, Cesare) dalla più vicina al 100% in giù */
const mpTendine = new Set(); /* tendine aperte: la pagina si ridisegna da sola */
function mpLineeTratta(t){ const L = mpLineeDi(t), O = t.A && t.B && t.pts && !t.retta && mpLinTreno(t.a) && t.a.stato !== "fatta" && mpLinVivo(MP.giorno) ? mpLinOpz(t.A.s, t.B.s) : [], cel = O.length ? mpCelle(t.pts, new Set()) : null, ora = O.find(o=>mpLinStesso(o.cel, cel)), scegli = O.length > 1 || (O.length === 1 && !ora);
  if (scegli) for (const o of O) if (o !== ora) for (const g of o.G) if (!L.some(x=>x.g === g)) { const p = g.pts, n = p.length; L.push({g, l:g.linee[0], rov:mpLinDist(p[0], p[1], t.B.s.x, t.B.s.y) + mpLinDist(p[n-2], p[n-1], t.A.s.x, t.A.s.y) < mpLinDist(p[0], p[1], t.A.s.x, t.A.s.y) + mpLinDist(p[n-2], p[n-1], t.B.s.x, t.B.s.y), intera:false, km:0, tot:g.km}); } /* (24/12, Cesare) anche l'alternativa */
  if (!L.length) return null; const ch = MP.giorno + "#" + t.idx, d = document.createElement("details"), su = document.createElement("summary"); d.className = "mpLinD"; d.open = mpTendine.has(ch);
  su.textContent = "Linee preferite attraversate (" + L.length + ")"; d.append(su); d.addEventListener("toggle", ()=>{ if (d.open) mpTendine.add(ch); else mpTendine.delete(ch); });
  for (const x of L) { const r = document.createElement("div"), dot = document.createElement("i"), b = document.createElement("span"), sm = document.createElement("small"); dot.className = "mpDot"; dot.style.background = mpColLinea(x.g); b.textContent = x.rov ? x.l.a + " → " + x.l.da : x.l.da + " → " + x.l.a;
    const m = x.intera ? mpTempiMedia(x.l, x.rov) : null; sm.textContent = mpKm(x.km) + " su " + mpKm(x.tot) + (m != null ? " · media " + Math.round(m) + " min" : ""); r.append(dot, b);
    if (x.intera) { const o = icona("ora"), et = t.g === "treno" ? "Percorsa per intero: il tempo si registra" : "Percorsa per intero"; o.removeAttribute("aria-hidden"); o.setAttribute("role", "img"); o.setAttribute("aria-label", et); o.title = et; r.append(o); } /* (22/12, Cesare) orologio = linea al 100% */
    if (scegli) { const mia = ora && ora.G.includes(x.g), o = mia ? ora : O.find(o=>o !== ora && o.G.includes(x.g)); if (o) { r.classList.add("mpLinS"); r.setAttribute("role", "button"); r.tabIndex = 0; r.setAttribute("aria-label", b.textContent + (mia ? ", linea attraversata: tocca per confermarla" : ", linea alternativa: tocca per passare da qui"));
      if (!mia && !x.intera) { const v = icona("bivio"); v.classList.add("bivio"); r.append(v); } const fai = ()=>mpLinTocca(t, o); r.addEventListener("click", fai); r.addEventListener("keydown", e=>{ if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fai(); } }); } }
    r.append(sm); d.append(r); }
  return d; }
// (24/12, Cesare) IL TRENO PASSA DALLE LINEE PREFERITE. Se una linea preferita (o più linee in fila) va dalla partenza all'arrivo, il percorso è il suo anche se non è il più corto;
// se ce ne sono due o più si tocca quella voluta nell'elenco "Linee preferite attraversate" (l'alternativa ha il bivio) e senza scelta il treno non parte.
// La scelta sta nell'attività: a.lin = {id, k} (id delle linee uniti da +, percorsi uniti da |). Percorso a mano (a.via) e linea d'aria vincono. Un'attività finita senza a.lin resta col calcolo di prima.
const MP_LINT = 500, MP_LINQ = 120, mpLinDist = (x1, y1, x2, y2) => Math.hypot(x1 - x2, y1 - y2) * Math.cos(mpLat((y1 + y2)/2)*Math.PI/180);
const mpLinCopre = (x, y) => { let n = 0; for (const c of y) if (x.has(c)) n++; return y.size ? n/y.size : 0; }; // quanta parte di y sta in x
const mpLinStesso = (x, y) => mpLinCopre(x, y) >= .95 && mpLinCopre(y, x) >= .95;
const mpLinRov = pts => { const v = []; for (let i = pts.length - 2; i >= 0; i -= 2) v.push(pts[i], pts[i+1]); return v; };
let mpLinC = {ch:null, m:new Map()};
function mpLinOpz(A, B){ // strade fatte di linee preferite da A a B, dalla più corta
  if (!MP.rete || !A || !B || A === B) return []; const G = mpLineeMappa(); if (!G.length) return []; if (mpLinC.ch !== MP.linP) mpLinC = {ch:MP.linP, m:new Map()};
  const ch = [A.x, A.y, B.x, B.y].map(Math.round).join(","); if (mpLinC.m.has(ch)) return mpLinC.m.get(ch);
  const E = G.map(g=>({g, n:g.pts.length})), out = [], fila = (x, y, usate, soste) => { for (const {g, n} of E) { if (usate.some(u=>u.g === g)) continue;
      for (const rov of [false, true]) { const p = g.pts, s = rov ? [p[n-2], p[n-1]] : [p[0], p[1]], f = rov ? [p[0], p[1]] : [p[n-2], p[n-1]]; if (mpLinDist(x, y, s[0], s[1]) > MP_LINT || soste.some(q=>mpLinDist(q[0], q[1], f[0], f[1]) <= MP_LINT)) continue;
        const U = [...usate, {g, rov}]; if (mpLinDist(f[0], f[1], B.x, B.y) <= MP_LINT) out.push(U); else if (U.length < 4) fila(f[0], f[1], U, [...soste, f]); } } };
  fila(A.x, A.y, [], [[A.x, A.y]]);
  let V = out.map(U=>{ const pts = [], cel = new Set(); let km = 0, doppi = 0; for (const {g, rov} of U) { pts.push(...(rov ? mpLinRov(g.pts) : g.pts)); km += g.km; const c = mpCelle(g.pts, new Set()); for (const z of c) if (cel.has(z)) doppi++; else cel.add(z); }
    return {id:U.map(u=>u.g.linee[0].id || "").join("+"), k:U.map(u=>u.g.k).join("|"), G:U.map(u=>u.g), pts, km, cel, doppi}; });
  if (V.some(o=>o.G.length > 1)) { const c = mpPercorso(A, B), min = Math.min(c ? c.km : Infinity, ...V.map(o=>o.km)); const gi = c ? mpLinInv(c.pts) : 9; V = V.filter(o=>o.G.length === 1 || (o.km <= 1.3*min && o.doppi <= 4 && mpLinInv(o.pts) <= gi)); } // più linee in fila: niente giri larghi né avanti e indietro
  V.sort((p, q)=>p.G.length - q.G.length || p.km - q.km); const R = []; for (const o of V) if (!R.some(r=>mpLinStesso(r.cel, o.cel))) R.push(o); // stessa strada salvata due volte = una sola
  R.sort((p, q)=>p.km - q.km); mpLinC.m.set(ch, R); return R; }
const mpLinTreno = a => { const g = gruppo(a.tipo); return g === "treno" || g === "scorta"; };
const mpLinScelta = (a, O) => a.lin ? O.find(o=>(a.lin.id && o.id === a.lin.id) || o.k === a.lin.k) || null : null;
function mpLinUsa(a, A, B){ // la strada preferita che l'attività segue adesso, oppure null
  if (!mpLinTreno(a) || (a.via || []).length || a.aria || (a.stato === "fatta" && !a.lin)) return null; const O = mpLinOpz(A, B); return mpLinScelta(a, O) || (a.stato === "fatta" ? null : O[0] || null); }
// (26/12, Cesare) se le linee preferite coprono solo una parte del viaggio (il treno le lascia a metà o parte altrove): la strada più breve con più km possibile su quelle linee.
// Fuori dalle linee un km pesa per 3: si allunga di 2 km al massimo per ogni km portato sulle linee; si cerca prima senza inversioni di marcia, poi contandole 40 km. Mai oltre il doppio della strada più corta né con più inversioni.
// null = nessun vantaggio, vale la più corta. Esempio: Busto Arsizio-Chiasso, la più corta passa da Varese e inverte, con la Monza-Chiasso preferita si passa da Rho e Monza
function mpLinInv(pts){ // inversioni di marcia lungo un percorso: 400 m prima e 400 m dopo in versi opposti
  const L = [0]; for (let i = 2; i < pts.length; i += 2) L.push(L[L.length-1] + mpLinDist(pts[i-2], pts[i-1], pts[i], pts[i+1])); const T = L[L.length-1]; let n = 0, ult = -1e9, hs = [0, 0, 0];
  const at = (d, q) => { let h = hs[q]; while (h < L.length - 2 && L[h+1] < d) h++; hs[q] = h; const t = (d - L[h])/((L[h+1] - L[h]) || 1); return [pts[2*h] + t*(pts[2*h+2] - pts[2*h]), pts[2*h+1] + t*(pts[2*h+3] - pts[2*h+1])]; };
  for (let d = 400; d <= T - 400; d += 50) { const a = at(d - 400, 0), b = at(d, 1), c = at(d + 400, 2), ax = b[0] - a[0], ay = b[1] - a[1], bx = c[0] - b[0], by = c[1] - b[1]; if (ax*bx + ay*by < -.5*Math.hypot(ax, ay)*Math.hypot(bx, by)) { if (d - ult > 800) n++; ult = d; } }
  return n; }
function mpLinQuota(P, o, cel, n = P.length/2){ // [metri, metri sulle linee] di una spezzata: conta anche il binario accanto
  let t = 0, q = 0; for (let i = 1; i < n; i++) { const a = o + 2*i, x = P[a-2], y = P[a-1], dx = P[a] - x, dy = P[a+1] - y, m = mpLinDist(x, y, P[a], P[a+1]), z = Math.max(1, Math.ceil(Math.hypot(dx, dy)/200)); for (let j = 0; j < z; j++) { t += m/z; if (cel.has(Math.floor((x + dx*(j + .5)/z)/MP_LINQ) + "," + Math.floor((y + dy*(j + .5)/z)/MP_LINQ))) q += m/z; } }
  return [t, q]; }
function mpLinSu(G){ // quanta parte di un arco della rete sta sulle linee preferite (entro circa 100 m), calcolata quando serve
  if (mpLinC.su) return mpLinC.su; const cel = new Set(), arc = new Map();
  for (const {pts:p} of G) for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i-2], dy = p[i+1] - p[i-1], z = Math.max(1, Math.ceil(Math.hypot(dx, dy)/(MP_LINQ/2))); for (let j = 0; j <= z; j++) { const cx = Math.floor((p[i-2] + dx*j/z)/MP_LINQ), cy = Math.floor((p[i-1] + dy*j/z)/MP_LINQ); for (let h = -1; h < 2; h++) for (let v = -1; v < 2; v++) cel.add((cx + h) + "," + (cy + v)); } }
  return mpLinC.su = {cel, di:e=>{ let q = arc.get(e.i); if (q === undefined) { const [t, l] = mpLinQuota(MP.rete.P, 2*e.o, cel, e.n); arc.set(e.i, q = t ? l/t : 0); } return q; }}; }
function mpLinStrada(A, B, su, f, gira){ // strada più leggera da A a B: un km fuori dalle linee (su = parte di ogni arco sulle linee) pesa f volte, un'inversione di marcia pesa gira metri
  const R = MP.rete, AA = mpAgganci(A), BB = mpAgganci(B), pw = e => { const q = su.di(e); return e.w * (q + f*(1 - q)); }, cl = Math.cos(mpLat(B.y)*Math.PI/180), h = n => Math.max(0, Math.hypot(R.NX[n] - B.x, R.NY[n] - B.y)*cl*.9 - 500);
  const via = (e, n) => { const v = n === e.n1 ? 1 : -1, o = 2*(n === e.n1 ? e.o : e.o + e.n - 1), x = R.P[o], y = R.P[o+1]; let dx = 0, dy = 0; for (let i = 1; i < e.n; i++) { dx = R.P[o + 2*v*i] - x; dy = R.P[o + 2*v*i + 1] - y; if (dx*dx + dy*dy > 10000) break; } return [dx, dy]; }; // verso con cui l'arco lascia il nodo
  const inv = (e, g, n) => { const a = via(e, n), b = via(g, n); return a[0]*b[0] + a[1]*b[1] > 0; }; // si riparte dalla parte da cui si è arrivati
  const dist = new Map(), prev = new Map(), heap = [], push = (e, n, d, p) => { const k = 2*e.i + (n === e.n2 ? 1 : 0); if (dist.has(k) && dist.get(k) <= d) return; dist.set(k, d); prev.set(k, p); mpHPush(heap, [d + h(n), d, k]); }; // stato = arco percorso e verso
  let meglio = Infinity, fine = null; for (const a of AA) { const e = R.E[a.e]; push(e, e.n1, a.f*pw(e) + 2*a.dm, a); push(e, e.n2, (1 - a.f)*pw(e) + 2*a.dm, a); for (const b of BB) if (a.e === b.e) { const c = Math.abs(a.f - b.f)*pw(e) + 2*(a.dm + b.dm); if (c < meglio) { meglio = c; fine = {a, b}; } } }
  const arr = new Map(); for (const b of BB) { const e = R.E[b.e]; for (const n of [e.n1, e.n2]) { if (!arr.has(n)) arr.set(n, []); arr.get(n).push([e, b, (n === e.n1 ? b.f : 1 - b.f)*pw(e) + 2*b.dm]); } }
  let giri = 0; while (heap.length && giri++ < 400000) { const [v, d, k] = mpHPop(heap); if (d > dist.get(k)) continue; if (v >= meglio) break; const e = R.E[k >> 1], n = k & 1 ? e.n2 : e.n1;
    for (const [g, b, c] of arr.get(n) || []) { const t = d + c + (inv(e, g, n) ? gira : 0); if (t < meglio) { meglio = t; fine = {k, n, b, g}; } }
    for (const ei of R.adj[n]) { if (ei === e.i) continue; const g = R.E[ei]; push(g, g.n1 === n ? g.n2 : g.n1, d + pw(g) + (inv(e, g, n) ? gira : 0), k); } }
  if (!fine) return null; const P = [], pz = (e, x, y) => { P.unshift([e, x, y]); };
  if (fine.a) pz(R.E[fine.a.e], fine.a.f, fine.b.f); else { pz(fine.g, fine.n === fine.g.n1 ? 0 : 1, fine.b.f); let k = fine.k; for (;;) { const e = R.E[k >> 1], p = prev.get(k), y = k & 1; if (typeof p === "number") { pz(e, 1 - y, y); k = p; } else { pz(e, p.f, y); break; } } }
  let lun = 0; const pts = []; for (const [e, x, y] of P) { const m = Math.abs(x - y)*e.len; lun += m; pts.push(...mpPezzo(e, x, y)); } return {km:lun/1000, su:mpLinQuota(pts, 0, su.cel)[1]/1000, pts}; }
function mpLinParte(A, B){ if (!MP.rete || !A || !B || A === B) return null; const G = mpLineeMappa(), C = mpPercorso(A, B); if (!G.length || !C) return null; if (mpLinC.ch !== MP.linP) mpLinC = {ch:MP.linP, m:new Map()};
  const ch = "~" + [A.x, A.y, B.x, B.y].map(Math.round).join(","); if (mpLinC.m.has(ch)) return mpLinC.m.get(ch);
  const su = mpLinSu(G), su0 = mpLinQuota(C.pts, 0, su.cel)[1]/1000, inv = mpLinInv(C.pts); let R = null;
  for (const gira of [5e5, 4e4]) { const p = R ? null : mpLinStrada(A, B, su, 3, gira); if (p && p.km <= 2*C.km && p.su > su0 + .5 && p.km - p.su < C.km - su0 - .5 && mpLinInv(p.pts) <= inv) R = {km:p.km, pts:p.pts}; }
  mpLinC.m.set(ch, R); return R; }
const MP_LINP = {id:"", k:"~"}; // a.lin di un treno partito con le linee preferite solo in parte
function mpLinPerc(a, st){ const o = mpLinUsa(a, st[0], st[st.length-1]); if (o) return {km:o.km, pts:o.pts};
  const p = mpLinTreno(a) && st.length === 2 && !(a.via || []).length && !a.aria && (a.stato !== "fatta" || (a.lin && a.lin.k === MP_LINP.k)) ? mpLinParte(st[0], st[1]) : null; return p || mpTrattaPunti(st); }
const mpLinChiave = a => (a.lin ? a.lin.k : a.stato === "fatta" ? "-" : "") + "#" + (MP.linP ? MP.linP.ch : "");
function mpLinDaA(a, i){ const da = a.da || (i === 0 ? mpImp().base || "" : ""), rv = (n, r) => { const s = r && r.id ? mpRisolvi(n, r) : null; if (s) return s; const m = n ? mpTrova(n) : null; return m && m.s; }; return [rv(da, a.daRif), rv(a.a, a.aRif)]; }
// giorni in cui la regola vale: da oggi in poi, e il turno di notte cominciato ieri finché ha un'attività in corso. I turni passati restano com'erano
const mpLinVivo = k => { const g = dataDi(k), o = oggi(); if (g >= o) return true; const [y, m, d] = o.split("-").map(Number), i = new Date(y, m - 1, d - 1, 12); return g === i.getFullYear() + "-" + pad(i.getMonth() + 1) + "-" + pad(i.getDate()) && !!S && S.data === k && !S.cassa && !!S.seq && S.seq.some(a=>a.stato === "corso"); };
const mpLinVal = o => ({id:o.id, k:o.k});
function mpLinFissa(fine){ // la strada seguita si scrive nell'attività in corso: resta quella anche a treno finito e se poi cambiano le linee. fine = anche se la scelta tra due non è stata fatta
  try { if (!MP.rete || !S || !S.seq || S.cassa || !mpLinVivo(S.data)) return; S.seq.forEach((a, i)=>{ if (a.stato !== "corso" || !mpLinTreno(a) || (a.via || []).length || a.aria) return; const E = mpLinDaA(a, i), O = mpLinOpz(...E); if (!O.length) { if (!a.lin && mpLinParte(...E)) a.lin = {...MP_LINP}; return; } if (mpLinScelta(a, O)) return; if (O.length === 1 || fine) a.lin = mpLinVal(O[0]); }); } catch(e) { console.warn("linea preferita", e); } }
const mpLinManca = i => { const a = S.seq[i]; if (!a || gruppo(a.tipo) !== "treno" || (a.via || []).length || a.aria) return false; const O = mpLinOpz(...mpLinDaA(a, i)); return O.length > 1 && !mpLinScelta(a, O); };
let mpLinAtt = false, mpLinU = null, mpLinVai = false;
function mpLinFerma(i, riprova){ // prima di far partire il treno i: true = non parte adesso (linea da scegliere, oppure mappa ancora da caricare: poi riprova da solo)
  const a = S.seq[i]; if (!a || a.stato !== "prog" || gruppo(a.tipo) !== "treno" || (a.via || []).length || a.aria || !mpLineeVere().length) return false;
  if (!MP.rete) { if (mpLinAtt) return true; mpLinAtt = true; const u = a.u; let t = 0; const poi = ok => { if (!mpLinAtt) return; mpLinAtt = false; clearTimeout(t); if (S && S.seq && S.seq.some(x=>x.u === u && x.stato === "prog")) riprova(ok); }; t = setTimeout(()=>poi(false), 8000); mpCarica().then(()=>poi(true), ()=>poi(false)); return true; }
  try { if (!mpLinManca(i)) return false; } catch(e) { console.warn("linea preferita", e); return false; }
  MP.turno = MP.giorno = S.data; MP.sel = null; mpLinU = a.u; mpLinVai = true; mpTendine.add(S.data + "#" + i); if (location.hash === "#mappa") renderMappa(); else { MP.vista = null; location.hash = "mappa"; } return true; }
function mpLinTocca(t, o){ mpAttAgg(MP.giorno, t.idx, x=>{ x.lin = mpLinVal(o); delete x.via; delete x.aria; delete x.cop; }); mpTendine.add(MP.giorno + "#" + t.idx); if (mpLinU === t.a.u) { mpLinU = null; location.hash = "turno"; return; } /* (25/12) il treno aspettava questa scelta: si torna al Turno, dove c'è Avanti */ renderMappa(); }
function mpLuogo(testo, m){ const b = document.createElement("button"); b.type = "button"; b.className = "lk"; b.textContent = m ? m.s.nome : testo + " ?";
  b.title = m ? (m.certo ? "" : "Scelta automatica: tocca per correggere") : "Non trovata: tocca per sceglierla"; b.addEventListener("click", ()=>mpScegli(testo)); return b; }
// (19/12, Cesare) ITINERARIO DISEGNATO: tocchi partenza, passaggi e arrivo; tra un tocco e l'altro si seguono i binari.
// Fatto → Da, A e i passaggi (a.via, nomi esatti della mappa) vanno nell'attività, sul turno salvato o sul programmato.
function mpDisInizia(t){ $("mpDbP").hidden = true; const a = t.a, kind = mpTipoK(a.tipo), sd = mpStdAtt(a), r0 = t.g === "auto" || t.g === "cam"; /* (21/12, Cesare) navigatore: cambia solo l'attività di questo turno */
  let punti = t.A && t.B && !t.vuota ? [t.A.s, ...(t.V || []).filter(Boolean).map(v=>v.s), t.B.s] : [], retta = r0 || !!a.aria, std = null;
  punti = punti.map(baViva);
  if (sd) { const P = mpStdPunti(sd.l); if (P) { punti = P; retta = r0 || kind !== "manovre" || !!sd.l.aria; std = {kind:sd.kind, ...mpKRif(sd.l), nome:mpNomeK(sd.l), min:sd.l.min}; } }
  MP.dis = {k:MP.giorno, idx:t.idx, g:t.g, kind, att:true, lin:mpLinVivo(MP.giorno) || a.lin ? {tipo:a.tipo, stato:a.stato, lin:a.lin} : null, retta, std, std0:sd ? mpNomeK(sd.l) : null, nome:"Ridisegna · " + a.tipo + (a.treno ? " " + a.treno : ""), punti, agg:[], perc:null, st:[], rs:[]};
  MP.sel = null; MP.selL = null; MP.selB = null; MP.poiNuovo = null; mpInfo(); mpOpzioni(); $("mpDb").hidden = false; if (punti.length >= 2) mpDisCalcola(); if (std) std.firma = mpFirma(MP.dis); mpDisTesto();
  $("mpW").scrollIntoView({behavior:"smooth", block:"center"}); mpRidisegna(); }
function mpDisCalcola(){ const D = MP.dis, P = D.punti;
  if (P.length < 2) D.perc = null;
  else if (D.retta || ((D.linea ? D.linea.kind : D.kind) === "manovre" && !mpTrattaPunti(P))) { /* (20/12, Cesare) le manovre vanno in linea d'aria se non c'è un percorso */ let km = 0, pts = []; for (let i = 1; i < P.length; i++) { km += Math.hypot(P[i].x - P[i-1].x, P[i].y - P[i-1].y) * Math.cos(mpLat((P[i].y + P[i-1].y)/2)*Math.PI/180) / 1000; pts.push(P[i-1].x, P[i-1].y, P[i].x, P[i].y); } D.perc = {km, pts}; }
  else D.perc = D.lin && P.length === 2 ? mpLinPerc(D.lin, P) : mpTrattaPunti(P); // (26/12) senza tappe si parte dal percorso che il treno segue già
  mpDisTesto(); mpRidisegna(); }
function mpDisTesto(){ const D = MP.dis, P = D.punti, el = $("mpDbT"); el.textContent = "";
  const b = document.createElement("b"); b.textContent = D.nome; el.append(b);
  const sm = document.createElement("small");
  if (D.linea) sm.textContent = (D.perc ? P.map(s=>s.nome).join(" → ") + " · " + mpKm(D.perc.km) : "Tra queste stazioni non ci sono binari: togli l'ultima.") + (D.trOn ? ". Tratto della prestazione: tocca " + (D.tr.length ? "l'altro estremo." : "il primo estremo sul percorso.") : ". Tocca una stazione per far passare la linea da lì, toccala di nuovo per toglierla." + (D.linea.kind === "linee" ? " Prestazione: " + (D.tr.length === 2 ? "tratto " + D.tr[0].nome + " – " + D.tr[1].nome : "tutta la linea") + "." : ""));
  if (D.linea) { const bp = $("mpDbP"); bp.textContent = D.trOn ? "Tutta la linea" : "Segna il tratto"; }
  else if (D.ed) sm.textContent = "Tocca un tuo punto o un binario aggiunto per vederlo. Punto: un punto nuovo sotto il mirino. Sposta: sposti un tuo punto. Binario: aggiungi un binario che manca.";
  else sm.textContent = !P.length ? "Tocca sulla mappa la partenza." : P.length === 1 ? "Ora tocca l'arrivo: il percorso si traccia da solo." : P.map(s=>s.nome).join(" → ") + (D.perc ? " · " + mpKm(D.perc.km) : " · tra queste stazioni non ci sono binari") + "." + (D.std ? (mpFirma(D) === D.std.firma ? " Percorso di " + D.std.nome + "." : " Cambiato solo in questo turno: " + D.std.nome + " resta com'è.") : "") + " Se il percorso non va bene tocca una stazione o un punto da cui passare; toccalo di nuovo per toglierlo.";
  if (D.tool === "rig") sm.textContent = D.rig && D.rig.length === 2 ? "Righello: " + mpRigTesto(D.rig) + ". Tocca ancora per misurare un'altra distanza." : "Righello: tocca " + (D.rig && D.rig.length ? "il secondo punto." : "il primo punto (si aggancia a stazioni, punti e binari).");
  else if (D.tool === "sposta") sm.textContent = "Sposta: tocca uno dei tuoi punti, poi muovi la mappa sotto il mirino e salva.";
  else if (D.tool === "bin") sm.textContent = mpBinTesto(D);
  else if (P.length >= 2 && !D.trOn && !D.ed) sm.textContent += " Trascina una tappa per spostarla, tienila premuta per toglierla.";
  el.append(sm); $("mpDbX").hidden = !!D.ed; $("mpDbF").disabled = !D.ed && (P.length < 2 || !D.perc || (!!D.linea && (P[0].nome !== D.linea.da || P[P.length-1].nome !== D.linea.a))); mpEdBarra(); }
function mpDisChiudi(){ MP.dis = null; MP.poiNuovo = null; MP.selB = null; $("mpDb").hidden = true; try { mpOpzioni(); mpInfo(); } catch(e) {} mpRidisegna(); }
function mpAttAgg(k, idx, metti){ const F = mpFonte(k); // cambia un'attività del turno (salvato o programmato)
  if (F.f === "s") { metti(F.seq[idx]); if (S && F.d === S) salva(); else try { F.d.aggiornato = new Date().toISOString(); localStorage.setItem(KEY(k), JSON.stringify(F.d)); } catch(e) {} }
  else if (F.d && F.d.attivita && F.d.attivita[idx]) { metti(F.d.attivita[idx]); dbSicuro(()=>dbProg(k, F.d)); try { localStorage.setItem(KEYP(k), JSON.stringify(F.d)); } catch(e) {} if (S && S.data === k && S.seq && S.seq[idx]) { metti(S.seq[idx]); salva(); } } }
function mpDisSalva(){ const D = MP.dis; if (!D) return; if (D.ed) { const m = D.mod; mpDisChiudi(); renderMappa(); if (!curatore() && cuMappa()) { cuProvaVedi(); return; } if (m) msg("Modifiche alla mappa salvate."); return; }
  const P = D.punti; if (P.length < 2 || !D.perc) return;
  if (D.linea) return mpLineaSalva(D); // (20/12) percorso di una linea preferita
  const da = P[0].nome, al = P[P.length-1].nome, via = P.slice(1, -1).map(s=>s.nome), leg = !!D.std && mpFirma(D) === D.std.firma, o0 = mpImp();
  /* (21/12, Cesare) uguale allo standard: l'attività resta collegata; cambiato: tappe e percorso nell'attività, lo standard non cambia */
  const metti = o => { o.da = da; o.a = al; delete o.lin; if (via.length && !leg) o.via = via; else delete o.via;
    if (leg) { o.manRif = mpKRif(D.std); delete o.aria; delete o.std; if (D.std.min && (!o.dur || +o.dur === durDef(o.tipo))) o.dur = D.std.min; }
    else { if (o.manRif) { delete o.manRif; if (D.std0) o.std = D.std0; } if (D.retta && D.g !== "auto" && D.g !== "cam") o.aria = true; else delete o.aria; }
    for (const [s, r] of [[P[0], "daRif"], [P[P.length-1], "aRif"]]) { const g = s.poi ? mpRifDi(s.nome, o0) : null; if (g) o[r] = g; else delete o[r]; } };
  mpAttAgg(D.k, D.idx, metti);
  for (const s of P) mpLuoghi[mpNorm(s.nome)] = s.nome; mpSalvaLuoghi(); MP.perc.clear();
  msg((leg ? "Attività collegata a " + D.std.nome : "Percorso salvato solo per questo turno") + ": " + P.map(s=>s.nome).join(" → ") + "."); mpDisChiudi(); renderMappa(); }
// scegliere a mano la stazione di una località scritta nei turni (vale per tutti i giorni)

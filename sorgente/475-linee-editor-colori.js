function mpLineeOk(B){ // controlla e pulisce le linee prima di salvare: testo d'errore oppure ""
  const chiavi = new Set();
  for (const l of B.linee || []) { if (!l || l.unita) continue; for (const nn of ["da", "a"]) { const v = l["_e" + nn]; if (v == null) continue; const x = mpNomeEsatto(v); if (!x) return "“" + v.trim() + "” non è una stazione né un punto della mappa: scegli un nome dai suggerimenti."; const e = mpLineaEstremo(l, nn, x, B); if (e) return e; delete l["_e" + nn]; }
    const nm = mpNomeLinea(l);
    if (chiavi.has(mpChiaveGruppo(l))) return "La linea " + nm + " c'è due volte."; chiavi.add(mpChiaveGruppo(l));
    for (const campo of ["prest", "prestR"]) { if (!Array.isArray(l[campo])) continue; const viste = new Set(), ok = [];
    for (const p of l[campo]) { let L = mpLocoL(p._loco != null ? p._loco : p.loco); const raw = String(p._t != null ? p._t : (p.t ?? "")).trim(); if (L.length > 1) L = L.filter(x=>x.toUpperCase() !== "TUTTE"); // (20/12, Cesare) "Tutte" si toglie se scrivi una locomotiva
      if (!L.length && !raw) continue;
      if (!L.length) return "Linea " + nm + ": manca il tipo di locomotiva.";
      const v = Number(raw.replace(",", ".")); if (!raw || !isFinite(v) || v <= 0 || v > 10000) return "Linea " + nm + ", " + L.join(", ") + ": prestazione da 1 a 10000 t.";
      for (const lo of L) { if (viste.has(lo.toUpperCase())) return "Linea " + nm + ": " + lo + " c'è due volte."; viste.add(lo.toUpperCase()); }
      ok.push({loco:L, t:Math.round(v)}); }
    l[campo] = ok; } }
  for (const l of B.linee || []) if (l) delete l._nuova;
  return ""; }
// disegno del percorso di una linea: si salvano le impostazioni, si apre la Mappa con la partenza già messa; Fatto quando l'ultima stazione è l'arrivo
function mpLineaDisegna(li, kind){ if (cuNo()) return; const KK = kind || "linee", B = bozzaMap, l = B && (B[KK] || [])[li]; if (!l) return; const da = l.da, a = l.a;
  salvaSet(); if ($("dSet").open) return; // errori nelle impostazioni: restano aperte
  const o = mpImp(), i = (o[KK] || []).findIndex(x=>x.da === da && x.a === a && mpChiaveLinea(x) === mpChiaveLinea(l)); if (i < 0) return;
  MP.per = "g"; MP.vista = null; MP.turno = null; location.hash = "mappa";
  mpCarica().then(()=>setTimeout(()=>{ const L0 = o[KK][i], s0 = mpRisolvi(da, L0.daRif), s1 = mpRisolvi(a, L0.aRif);
    if (!s0 || !s1) { msg("Le località della linea sono fuori dalla rete caricata: allarga i km di binario nelle impostazioni."); return; }
    // (20/12, Cesare) partenza e arrivo sono già noti: il percorso più breve si traccia subito (con i passaggi già salvati) e cambia a ogni stazione toccata
    const via = (L0.via || []).map(n=>mpRisolvi(n)).filter(Boolean);
    const trS = KK === "linee" && L0.tr ? [mpRisolvi(L0.tr.da, L0.tr.daRif), mpRisolvi(L0.tr.a, L0.tr.aRif)].filter(Boolean) : [];
    MP.dis = {linea:{i, da, a, kind:KK}, nome:"Ridisegna · " + (KK === "linee" ? "linea " + mpNomeLinea(L0) : mpNomeK(L0)), nomeK:KK !== "linee" ? mpNomeK(L0) : null, punti:[s0, ...via, s1], agg:[], perc:null, retta:KK === "camminamenti" || KK === "spostamenti" ? true : !!L0.aria, tr:trS.length === 2 ? trS : [], trOn:false, st:[], rs:[]}; MP.turno = null; MP.sel = null; MP.selL = null; MP.poiNuovo = null; mpInfo(); mpOpzioni(); /* (21/12, Cesare) mappa di modifica */
    $("mpDbP").hidden = KK !== "linee";
    $("mpDb").hidden = false; mpDisCalcola(); mpCentra([Math.min(s0.x, s1.x), Math.min(s0.y, s1.y), Math.max(s0.x, s1.x), Math.max(s0.y, s1.y)], 0.05); $("mpW").scrollIntoView({block:"center"}); }, 60)).catch(()=>{}); }
function mpLineaSalva(D){ const P = D.punti, o = mpImp(), l = (o[D.linea.kind || "linee"] || [])[D.linea.i];
  if (!l || l.da !== D.linea.da || l.a !== D.linea.a) { msg("Linea non trovata: riprova dalle impostazioni."); return; }
  if ((D.linea.kind || "linee") === "linee") { if (D.tr && D.tr.length === 2) { l.tr = {da:D.tr[0].nome, a:D.tr[1].nome}; const ra = mpRifDi(l.tr.da, o), rb = mpRifDi(l.tr.a, o); if (ra) l.tr.daRif = ra; if (rb) l.tr.aRif = rb; } else delete l.tr; }
  if ((D.linea.kind || "linee") === "manovre") { if (D.retta) l.aria = true; else delete l.aria; } if (D.nomeK != null) { const v = mpNomeTuo(D.nomeK, l); if (v) l.nome = v; else delete l.nome; } /* (21/12, Cesare) nome e linea d'aria dalla mappa di modifica */
  l.via = P.slice(1, -1).map(s=>s.nome); const pr = D.agg.find(s=>l.via.includes(s.nome)); if (pr) l.vn = pr.nome; else if (!l.vn || !l.via.includes(l.vn)) delete l.vn; if (!l.via.length) { delete l.via; delete l.vn; } mpSalvaImpL(o); MP.linP = null; MP.kP = null;
  msg("Percorso della linea salvato: " + mpNomeLinea(l) + "."); mpLineaTorna(D.linea.i, D.linea.kind); }
function mpLineaTocca(s){ const D = MP.dis, P = D.punti;
  if (D.trOn) { mpEdPush(); if (D.tr.length >= 2) D.tr = []; if (!D.tr.includes(s)) D.tr.push(s); if (D.tr.length === 2) D.trOn = false; mpDisTesto(); mpRidisegna(); return; } // (20/12, Cesare) estremi del tratto della prestazione
  if (P.length < 2) { if (P.includes(s)) return; mpEdPush(); P.push(s); mpDisCalcola(); return; }
  if (s === P[0] || s === P[P.length - 1]) return;
  const j = P.indexOf(s); mpEdPush(); if (j > 0) { P.splice(j, 1); D.agg = D.agg.filter(x=>x !== s); mpDisCalcola(); return; } // toccata di nuovo: si toglie
  const d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y); let bi = 1, bc = Infinity; // va nel tratto dove allunga meno la strada
  for (let i = 1; i < P.length; i++) { const c = d(P[i-1], s) + d(s, P[i]) - d(P[i-1], P[i]); if (c < bc) { bc = c; bi = i; } }
  P.splice(bi, 0, s); D.agg.push(s); mpDisCalcola(); }
function mpLineaTorna(i, kind){ // (20/12, Cesare) uscendo dal disegno si torna alle impostazioni delle linee (o delle manovre), con la linea aperta
  const KK = kind || "linee", l = (mpImp()[KK] || [])[i]; mpDisChiudi(); renderMappa();
  if (KK === "linee") { if (l) mpLinAperte.add(mpChiaveLinea(l)); apriSet("mappa"); } else { if (l) mpKAperte.add(l.id); apriSet(MP_KIND[KK].pag); } }
// (20/12, Cesare) sulla Mappa: casella "Linee preferite"; i dati di una linea si vedono toccandola
// (20/12, Cesare) colori stile metropolitana, almeno 15 (il primo è quello di prima, per le linee già salvate)
const MP_LCOL = ["#3F8F99", "#E2231A", "#009A49", "#0064B0", "#F28E1C", "#8E4F9E", "#9B6A3C", "#E879A8", "#00A3DA", "#8DC63F", "#00877A", "#1D3C8F", "#C2007A", "#8A8D1F", "#C9A227", "#8C8C8C", "#7FC8F8", "#FF7F6E"];
{ const d = $("dSet"); if (d) d.addEventListener("close", ()=>{ mpLinAperte.clear(); mpKAperte.clear(); }); } // (20/12, Cesare) uscendo dal menu Linee tutte le linee tornano chiuse
const mpChiaveGruppo = l => [mpChiaveLinea(l), mpChiaveLinea({da:l.a, a:l.da, via:(l.via || []).slice().reverse()})].sort()[0];
function mpColLinea(g){ const l = g.linee.find(l=>l.col); return l ? l.col : MP_LCOL[0]; }
function mpLineaVicina(wx, wy, tol){ let best = null, bd = tol;
  for (const g of mpLineeMappa()) for (let i = 2; i < g.pts.length; i += 2) { const ax = g.pts[i-2], ay = g.pts[i-1], dx = g.pts[i] - ax, dy = g.pts[i+1] - ay, l2 = dx*dx + dy*dy;
    const u = l2 ? Math.max(0, Math.min(1, ((wx - ax)*dx + (wy - ay)*dy)/l2)) : 0, d = Math.hypot(ax + u*dx - wx, ay + u*dy - wy); if (d < bd) { bd = d; best = g; } }
  return best; }
function mpInfoLinea(el){ const g = mpLineeMappa().find(g=>g.k === MP.selL.k); if (!g) { MP.selL = null; el.hidden = true; return; }
  el.hidden = false; el.textContent = ""; const l0 = g.linee[0], b = document.createElement("b"), dot = document.createElement("i"); dot.className = "mpDot"; dot.style.background = mpColLinea(g); const nz = (g.linee.find(l=>l.naz) || {}).naz; b.append(dot); if (nz) { const fl = document.createElement("i"); fl.className = "mpBand " + nz; fl.setAttribute("aria-label", nz === "ch" ? "Svizzera" : "Italia"); b.append(fl); } b.append(mpNomeLinea(l0));
  const t = document.createElement("small"); t.textContent = mpKm(g.km) + " · linea preferita"; el.append(b, t);
  { const u = mpUltGruppo(g, mpUltAuto()), r = document.createElement("small"); r.className = "mpUltT"; const dc = document.createElement("i"); dc.className = "mpDot"; dc.style.background = mpConCol(u);
    r.append(dc, u ? "Ultima percorrenza: " + u.split("-").reverse().join("/") : "Ultima percorrenza: mai registrata"); el.append(r); }
  { const l = l0, pn = mpPrestNome(l); if (l.tr) { const tr = document.createElement("small"); tr.textContent = pn + " sul tratto " + l.tr.da + " – " + l.tr.a; el.append(tr); }
    for (const rov of [false, true]) { const h = document.createElement("div"); h.className = "mpSelH"; h.textContent = pn + " da " + (rov ? l.a : l.da) + " verso " + (rov ? l.da : l.a); el.append(h);
      const P = document.createElement("div"); P.className = "mpSelP";
      for (const p of [...mpPrestSenso(l, rov)].sort((p, q)=>q.t - p.t)) { const a = document.createElement("span"), c = document.createElement("span"); a.textContent = mpLocoL(p.loco).join(", "); c.className = "n"; c.textContent = p.t + " t"; P.append(a, c); }
      const m = mpTempiMedia(l, rov), nT = ((rov ? l.tempiR : l.tempi) || []).length, a = document.createElement("span"), c = document.createElement("span"); a.textContent = "Tempo medio"; c.className = "n"; c.textContent = m != null ? Math.round(m) + " min" : nT + " di 5 viaggi"; P.append(a, c);
      el.append(P); } }
  const az = document.createElement("div"), bm = document.createElement("button"); az.className = "mpSelB"; bm.type = "button"; bm.className = "sm"; bm.textContent = cuMappa() ? "Modifica la linea" : "Apri la linea";
  bm.addEventListener("click", ()=>{ for (const l of g.linee) mpLinAperte.add(mpChiaveLinea(l)); apriSet("mappa"); }); az.append(bm); if (dlPronto) lvTasto({id:"linea|" + g.k, mappa:true, da:l0.da, a:l0.a, quanti:()=>g.km, vale:()=>!MP.turno && !MP.dis && !dlScelta && !!MP.selL && MP.selL.k === g.k}, ()=>g.pts, b=>t.after(b)); el.append(az); }
const MP_VISK = "turno.mappa.vista", mpVis = (()=>{ try { return JSON.parse(localStorage.getItem(MP_VISK)||"{}") || {}; } catch(e) { return {}; } })();
function mpLineeMappa(){ // percorsi delle linee preferite (una sola volta per strada, anche con i due sensi)
  const L = mpLineeVere(), ch = JSON.stringify(L, (k, v)=>k === "ult" || k === "tempi" || k === "tempiR" ? undefined : v) + "|" + (MP.rete ? MP.rete.S.length : 0); if (MP.linP && MP.linP.ch === ch) return MP.linP.v;
  const per = new Map(); for (const l of L) { const k = mpChiaveGruppo(l); let g = per.get(k);
    if (!g) { const p = mpPuntiLinea(l); if (!p) continue; g = {k, pts:p.pts, km:p.km, linee:[]}; per.set(k, g); } g.linee.push(l); }
  const v = [...per.values()]; mpVicine(v); // (20/12, Cesare) dove due linee coincidono si affiancano, come nelle mappe della metro
  // località comprese nelle linee (entro ~150 m dal percorso): con la casella attiva sono le sole mostrate
  const st = new Set(), C2 = 2000, gs = new Map(); for (const s of MP.rete.S) { const k = Math.floor(s.x/C2) + "," + Math.floor(s.y/C2); (gs.get(k) || gs.set(k, []).get(k)).push(s); }
  for (const g of v) { const lim = 150/Math.cos(mpLat(g.pts[1])*Math.PI/180);
    for (let i = 2; i < g.pts.length; i += 2) { const ax = g.pts[i-2], ay = g.pts[i-1], dx = g.pts[i] - ax, dy = g.pts[i+1] - ay, l2 = dx*dx + dy*dy;
      for (let cx = Math.floor((Math.min(ax, ax + dx) - lim)/C2); cx <= Math.floor((Math.max(ax, ax + dx) + lim)/C2); cx++) for (let cy = Math.floor((Math.min(ay, ay + dy) - lim)/C2); cy <= Math.floor((Math.max(ay, ay + dy) + lim)/C2); cy++)
        for (const s of gs.get(cx + "," + cy) || []) { if (st.has(s)) continue; const u = l2 ? Math.max(0, Math.min(1, ((s.x - ax)*dx + (s.y - ay)*dy)/l2)) : 0; if (Math.hypot(ax + u*dx - s.x, ay + u*dy - s.y) <= lim) st.add(s); } } }
  v.staz = st; v.estr = new Set(L.flatMap(l=>[mpRisolvi(l.da, l.daRif), mpRisolvi(l.a, l.aRif)]).filter(Boolean)); MP.linP = {ch, v}; return v; }
/* (22/12, Cesare) Mappa turno: gli stessi tasti del Turno (Inizia/Avanti e Fuori programma). Non nella mappa generale né mentre ridisegni. */
function mpDock(){ if (!MP || location.hash !== "#mappa") return; // (25/12, Cesare) sulla Mappa niente isole, nemmeno in Mappa turno: i comandi del turno stanno solo nel Turno
  $("dock").hidden = true; document.body.classList.remove("conDock"); $("guida").hidden = true; }
function mpOpzioni(){ const el = $("mpOpz"); if (!el) return; mpDock(); if (MP.dis) { el.hidden = true; $("mpConL").hidden = true; $("mpTisoH").hidden = true; if (dlPronto) lvSegui(); return; } const o = mpImp(), tu = !!MP.turno, ci = mpLineeVere(o).length, iso = !!(MP.iso || MP.isoDati), nm = tu ? mpKTurno("manovre").length : (o.manovre || []).length, nc = tu ? mpKTurno("camminamenti").length : (o.camminamenti || []).length, ns = tu ? mpKTurno("spostamenti").length : (o.spostamenti || []).length, np = (o.poi || []).length;
  const tre = tu && (MP.tratte || []).some(t=>t.g === "treno"), tt = tu && mpLineeVere(o).some(l=>mpTempiMedia(l, false) != null || mpTempiMedia(l, true) != null);
  pvOpzioni(); if (dlPronto) dlOpzioni(); if (typeof icPronto !== "undefined" && icPronto) { icOpzioni(); itOpzioni(); } el.hidden = false; $("mpBinC").checked = mpVis.bin !== false; $("mpStzC").checked = mpVis.staz !== false; $("mpLunC").checked = !!mpVis.lungo; $("mpLunC").parentNode.hidden = tu || !ci || !mpVis.lin || !!mpVis.con || pvVista(); /* (21/12, Cesare) strati in ogni mappa */
  $("mpOraC").checked = !!mpVis.ora; $("mpOraC").parentNode.hidden = !tre; $("mpPrsC").checked = !!mpVis.pre; $("mpPrsC").parentNode.hidden = !(tre && ci); $("mpTisoC").checked = !!mpVis.tiso; $("mpTisoC").parentNode.hidden = !(tre && tt);
  if (!(tu && tt && mpVis.tiso)) $("mpTisoH").hidden = true;
  $("mpSpoC").checked = !!mpVis.spo; $("mpSpoC").parentNode.hidden = !ns; $("mpPoiC").checked = !!mpVis.poi; $("mpPoiC").parentNode.hidden = !np;
  $("mpManC").checked = !!mpVis.man; $("mpManC").parentNode.hidden = !nm; $("mpCamC").checked = !!mpVis.cam; $("mpCamC").parentNode.hidden = !nc;
  $("mpLinC").checked = !!mpVis.lin; $("mpLinC").parentNode.hidden = !ci || tu; $("mpIsoC").checked = !!mpVis.iso; $("mpIsoC").parentNode.hidden = !iso || tu;
  $("mpConC").checked = !!mpVis.con; $("mpConC").parentNode.hidden = !ci || tu; $("mpConL").hidden = !(ci && mpVis.con) || tu;
  /* (25/12, Cesare) caselle in gruppi: via i gruppi vuoti; Conoscenza linea mostra solo le linee, le altre caselle aspettano */
  const solo = !tu && !!ci && !!mpVis.con; for (const l of el.querySelectorAll("label")) { const i = l.firstElementChild; i.disabled = solo && i.id !== "mpConC"; l.classList.toggle("spento", i.disabled); }
  for (const g of el.querySelectorAll(".mpOpzG")) g.hidden = ![...g.querySelectorAll("label")].some(l=>!l.hidden); if (dlPronto) lvGruppi(el); }
{ const c4 = $("mpConC"); if (c4) c4.addEventListener("change", ()=>{ mpVis.con = c4.checked; if (c4.checked) { mpVis.dl = ""; mpVis.tem = mpVis.pas = mpVis.cop = mpVis.sdb = false; MP.selP = null; } try { localStorage.setItem(MP_VISK, JSON.stringify(mpVis)); } catch(e) {} if (!c4.checked && !mpVis.lin) { MP.selL = null; mpInfo(); } mpOpzioni(); mpRidisegna(); }); }
// (20/12, Cesare) CONOSCENZA LINEA: per ogni linea preferita la data dell'ultima percorrenza (l.ult, "AAAA-MM-GG", uguale nei due sensi).
// Si aggiorna da sola quando la linea compare nei turni dell'ultimo anno (treno o scorta, la linea intera da un estremo all'altro nello stesso giorno; oggi solo le attività fatte o in corso)
// e si può scrivere a mano nelle impostazioni. Colore: verde fino a 6 mesi, giallo 6-9, rosso 9-12, nero oltre l'anno o mai.
const MP_CEL = 500, mpCelle = (pts, set) => { for (let i = 2; i < pts.length; i += 2) { const ax = pts[i-2], ay = pts[i-1], dx = pts[i] - ax, dy = pts[i+1] - ay, m = Math.max(1, Math.ceil(Math.hypot(dx, dy)/(MP_CEL/2)));
    for (let k = (i === 2 ? 0 : 1); k <= m; k++) set.add(Math.floor((ax + dx*k/m)/MP_CEL) + "," + Math.floor((ay + dy*k/m)/MP_CEL)); } return set; };
function mpUltAuto(){ // {chiave gruppo: data più recente nei turni dell'ultimo anno}
  if (!MP.rete) return {}; const L = mpLineeMappa(), og = oggi(), ch = (MP.linP ? MP.linP.ch : "") + "|" + og; if (MP.ultC && MP.ultC.ch === ch) return MP.ultC.v;
  const v = {}, G = L.map(g=>({g, c:[...mpCelle(g.pts, new Set())]})).filter(o=>o.c.length), d = new Date(og + "T12:00:00");
  for (let n = 0; n <= 365 && G.some(o=>!v[o.g.k]); n++) { const dk = new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12), k = dk.getFullYear() + "-" + pad(dk.getMonth() + 1) + "-" + pad(dk.getDate()), cel = new Set();
    for (const kk of [k, id2(k)]) for (const t of mpTratte(kk)) if (t.pts && (t.g === "treno" || t.g === "scorta") && (n || t.a.stato === "fatta" || t.a.stato === "corso")) mpCelle(t.pts, cel);
    if (!cel.size) continue;
    for (const o of G) if (!v[o.g.k]) { let s = 0; for (const c of o.c) if (cel.has(c)) s++; if (s >= .95*o.c.length && cel.has(o.c[0]) && cel.has(o.c[o.c.length - 1])) v[o.g.k] = k; } } // (20/12, Cesare) solo se la linea è percorsa dall'inizio alla fine
  MP.ultC = {ch, v}; return v; }
function mpUltGruppo(g, U){ let u = (U || {})[g.k] || ""; for (const l of g.linee) if (l.ult && l.ult > u) u = l.ult; return u; }
function mpConCol(u){ if (!u) return "#000"; const gg = (new Date(oggi() + "T12:00:00") - new Date(u + "T12:00:00"))/864e5;
  return gg <= 182 ? mpVar("--ok") : gg <= 273 ? mpVar("--acc") : gg <= 365 ? mpVar("--err") : "#000"; }
function mpUltAggiorna(){ // porta nelle linee salvate le date trovate nei turni, se più recenti
  try { if (!MP.rete) return; const o = mpImp(); if (!(o.linee || []).length) return; const U = mpUltAuto(); let cambia = false;
    for (const l of o.linee) { const u = U[mpChiaveGruppo(l)]; if (u && (!l.ult || u > l.ult)) { l.ult = u; cambia = true; } }
    if (cambia) mpSalvaImpL(o); } catch(e) {} }
{ const c3 = $("mpIsoC"); if (c3) c3.addEventListener("change", ()=>{ mpVis.iso = c3.checked; try { localStorage.setItem(MP_VISK, JSON.stringify(mpVis)); } catch(e) {} mpRidisegna(); }); }
{ const c1 = $("mpLinC");
  if (c1) c1.addEventListener("change", ()=>{ mpVis.lin = c1.checked; try { localStorage.setItem(MP_VISK, JSON.stringify(mpVis)); } catch(e) {} if (!c1.checked && !mpVis.con) { MP.selL = null; mpInfo(); } mpOpzioni(); mpRidisegna(); }); }


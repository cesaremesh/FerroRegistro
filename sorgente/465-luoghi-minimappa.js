let mpLuogoSel = null;
function mpScegli(testo){ mpLuogoSel = testo; $("mpDT").textContent = "“" + testo + "” sulla mappa"; $("mpDQ").value = testo; mpLista(); $("dMp").showModal(); }
function mpLista(){ const L = $("mpDL"); L.textContent = ""; const c = mpCandidati($("mpDQ").value, 12);
  if (!c.length) { const p = document.createElement("p"); p.className = "hint"; p.textContent = "Nessuna stazione con questo nome: prova a scriverlo diverso."; L.append(p); }
  for (const s of c) { const b = document.createElement("button"); b.type = "button"; const sm = document.createElement("small"); sm.textContent = MP_TIPO[s.t]; b.append(s.nome, sm);
    b.addEventListener("click", ()=>{ mpLuoghi[mpNorm(mpLuogoSel)] = s.nome; mpSalvaLuoghi(); baRifai(mpLuogoSel); baPresto(1500); MP.perc.clear(); $("dMp").close(); renderMappa(); MP.vista = null; requestAnimationFrame(()=>{ const bx = mpBoxTratte(MP.tratte); if (bx) mpCentra(bx, 0.05); }); }); L.append(b); }
  const k = mpNorm(mpLuogoSel); $("mpDX").hidden = mpLuoghi[k] == null; }
function mpCerca(){ const q = $("mpQ").value, L = $("mpQL"); L.textContent = ""; if (!q.trim() || !MP.rete) { L.hidden = true; return; } L.hidden = false;
  for (const s of mpCandidati(q, 6)) { const b = document.createElement("button"); b.type = "button"; const sm = document.createElement("small"); sm.textContent = MP_TIPO[s.t]; b.append(s.nome, sm);
    b.addEventListener("click", ()=>{ MP.sel = s; $("mpQ").value = ""; L.hidden = true; const V = MP.vista; V.cx = s.x; V.cy = s.y; V.s = Math.max(V.s, 0.02); mpInfo(); mpRidisegna(); }); L.append(b); } }
{
  const cv = $("mpCv"); mpGesti(cv);
  $("mpPiu").addEventListener("click", ()=>{ MP.vista.s = Math.min(MP_ZMAX, MP.vista.s*2); mpRidisegna(); });
  $("mpMeno").addEventListener("click", ()=>{ MP.vista.s = Math.max(2e-5, MP.vista.s/2); mpRidisegna(); });
  $("mpTut").addEventListener("click", ()=>{ const b = mpBoxTratte(MP.tratte || []); if (b) mpCentra(b, 0.05); else { MP.vista = null; mpRidisegna(); } });
  $("mpGps").hidden = !GEO; $("mpGps").addEventListener("click", ()=>{ if (MP.gpsId != null) { mpGpsFerma(); MP.gps1 = null; MP.gpsErr = ""; MP.tisoR = null; mpGpsTesto(); mpRidisegna(); } else mpGpsAvvia(); });
  $("mpTuX").addEventListener("click", ()=>{ location.hash = "turno"; });
  $("tR").addEventListener("click", ()=>{ if (MP.turno) { MP.turno = null; MP.vista = null; MP.sel = null; if (MP.dis) mpDisChiudi(); } if (location.hash === "#mappa") renderMappa(); }); // dalla barra: mappa generale
  $("mpCtl").addEventListener("click", ()=>{ const l = $("mpCtlL"); l.hidden = !l.hidden; $("mpCtl").setAttribute("aria-expanded", String(!l.hidden)); });
  $("mpQ").addEventListener("input", mpCerca);
  $("mpDbP").addEventListener("click", ()=>{ const D = MP.dis; if (!D || !D.linea) return; mpEdPush(); D.tool = "perc"; D.rig = null; if (D.trOn) { D.trOn = false; D.tr = []; } else { D.trOn = true; D.tr = []; } mpDisTesto(); mpRidisegna(); });
  $("mpDbU").addEventListener("click", ()=>mpEdRipri("st", "rs")); $("mpDbR").addEventListener("click", ()=>mpEdRipri("rs", "st")); /* (21/12, Cesare) Annulla e Ripeti a più passi */
  $("mpDbX").addEventListener("click", ()=>{ if (MP.dis && MP.dis.mod && !doppio($("mpDbX"), "Tocca ancora: esci senza salvare")) return; if (MP.dis && MP.dis.linea) mpLineaTorna(MP.dis.linea.i, MP.dis.linea.kind); else mpDisChiudi(); });
  $("mpDbF").addEventListener("click", mpDisSalva);
  window.addEventListener("hashchange", ()=>{ if (location.hash !== "#mappa" && MP.dis) mpDisChiudi(); });
  $("mpDQ").addEventListener("input", mpLista);
  $("mpDX").addEventListener("click", ()=>{ delete mpLuoghi[mpNorm(mpLuogoSel)]; mpSalvaLuoghi(); MP.perc.clear(); $("dMp").close(); renderMappa(); });
  $("mpDC").addEventListener("click", ()=>$("dMp").close());
  addEventListener("resize", ()=>{ if (location.hash === "#mappa") mpRidisegna(); });
}

// (19/12, Cesare) Da/A delle attività: tra i suggerimenti anche le stazioni, fermate e scali della mappa (col tipo); scritto a mano resta valido.
/* (22/12, Cesare) località dove è finita l'attività precedente: {nome, loc} oppure null se prima non c'è niente */
function mpLocPrec(seq, i){ for (let j = i - 1; j >= 0; j--) { const x = seq[j], n = x.a || x.da; if (!n) continue; const s = MP.rete ? mpRisolvi(n, x.a ? x.aRif : x.daRif) || (mpTrova(n) || {}).s || null : null; return {nome:n, loc:s ? mpLocDiS(s) : null}; } return null; }
/* i punti di una località: lei stessa, i tuoi punti che le appartengono e gli estremi dei percorsi salvati lì */
function mpPuntiLoc(loc){ const o = mpImp(), v = new Map([[loc, "Località"]]); for (const p of o.poi || []) if (mpPoiLoc(p) === loc) v.set(p.nome, MP_TIPO[p.t]);
  for (const k in MP_KIND) for (const l of o[k] || []) { if (!l) continue; const L = mpKLoc(l, o); if (L[0] === loc && !v.has(l.da)) v.set(l.da, ""); if (L[1] === loc && !v.has(l.a)) v.set(l.a, ""); }
  return v; }
/* proposte per Da e A: appena tocchi il campo i punti della località in cui ti trovi (senza attività prima: tutti); scrivendo si cerca ovunque */
function mpLuoghi1(inp){ const L = $("fLuo"); if (!L) return; if (!MP.rete) mpCarica().then(()=>{ if (document.activeElement === inp) mpLuoghi1(inp); }).catch(()=>{});
  const cerca = inp.dataset.scritto === "1" ? inp.value.trim() : "", prec = mpLocPrec(S.seq, sel), v = new Map(), o = mpImp(); let tit = "";
  if (cerca) { const k = mpNorm(cerca), qui = prec && prec.loc ? mpPuntiLoc(prec.loc) : new Map(), ok = n => mpCandidati(cerca, 1, [{nome:n, t:0, k:mpNorm(n), ka:[]}]).length;
    for (const [n, t] of qui) if (ok(n)) v.set(n, t); for (const s of mpCandidati(cerca, 25, MP.tutte || (MP.rete && MP.rete.S) || [])) if (!v.has(s.nome)) v.set(s.nome, MP_TIPO[s.t]);
    for (const n of luoghiUsati()) if (!v.has(n) && ok(n)) v.set(n, "Già usata nei turni"); if (v.size === 1 && mpNorm([...v.keys()][0]) === k) v.clear(); }
  else if (prec) { tit = prec.loc || prec.nome; v.set(prec.nome, "Fine dell'attività precedente"); if (prec.loc) for (const [n, t] of mpPuntiLoc(prec.loc)) if (!v.has(n)) v.set(n, t); }
  else { if (o.base) v.set(o.base, "Base operativa"); for (const n of o.pref) if (!v.has(n)) v.set(n, "Preferita"); for (const p of [...(o.poi || [])].sort((x, y)=>x.nome.localeCompare(y.nome, "it"))) if (!v.has(p.nome)) v.set(p.nome, MP_TIPO[p.t]); for (const n of luoghiUsati()) if (!v.has(n)) v.set(n, "Già usata nei turni"); }
  L.textContent = ""; L.hidden = !v.size; if (!v.size) return;
  const h = document.createElement("small"); h.className = "mpLuT"; h.textContent = (inp.id === "fDa" ? "Da" : "A") + ": " + (cerca ? "risultati" : tit ? "punti di " + tit + ". Scrivi per cercarne altri" : "tutti i punti"); L.append(h);
  for (const [n, t] of v) { const b = document.createElement("button"); b.type = "button"; b.append(n); if (t) { const sm = document.createElement("small"); sm.textContent = t; b.append(sm); }
    b.addEventListener("pointerdown", e=>e.preventDefault()); b.addEventListener("click", ()=>{ inp.value = n; delete inp.dataset.scritto; L.hidden = true; inp.dispatchEvent(new Event("change")); }); L.append(b); } }
function mpLocSpia(){ const h = $("fLocH"); if (!h) return; if (!MP.rete) { h.hidden = true; return; }
  const no = ["fDa", "fA"].map(id=>$(id).value.trim()).filter(v=>v && !MP.rete.S.some(st=>st.nome === v || st.k === mpNorm(v) || st.ka.includes(mpNorm(v))));
  h.hidden = !no.length; h.textContent = no.length ? no.map(v=>"“" + v + "”").join(" e ") + (no.length > 1 ? " non sono stazioni" : " non è una stazione") + " della mappa: va bene se è un posto fuori dai binari, altrimenti scegli un nome dai suggerimenti." : ""; }
["fDa", "fA"].forEach(id=>{ const el = $(id); el.addEventListener("input", ()=>{ el.dataset.scritto = "1"; mpLuoghi1(el); mpLocSpia(); }); el.addEventListener("focus", ()=>{ delete el.dataset.scritto; mpLuoghi1(el); }); el.addEventListener("click", ()=>{ if ($("fLuo").hidden) mpLuoghi1(el); });
  el.addEventListener("blur", ()=>setTimeout(()=>{ if (!["fDa", "fA"].includes((document.activeElement || {}).id)) $("fLuo").hidden = true; }, 250)); el.addEventListener("change", mpLocSpia); });
// (19/12, Cesare) ARRIVO STIMATO CON LA VELOCITÀ MEDIA REALE: per treno, scorta e vettura in corso, se la stessa tratta
// (stesse località e passaggi) è già stata fatta, la durata attesa = km della mappa / velocità media degli ultimi viaggi (al netto dei fermi).
// La stima passa a fine prevista, fine max e deadline come prima. Senza storico o senza mappa resta la durata programmata.
let mpVelCache = new Map(), mpVelT = 0;
const mpChiaveTratta = a => [a.da, ...(a.via || []), a.a].map(mpNorm).join(">");
function mpVelStorico(a){
  if (!MP.rete) { mpCarica().catch(()=>{}); return null; }
  if (frOraVera() - mpVelT > 600000) { mpVelCache.clear(); mpVelT = frOraVera(); }
  const g = gruppo(a.tipo), ch = g + "|" + mpChiaveTratta(a) + "|" + mpLinChiave(a); if (mpVelCache.has(ch)) return mpVelCache.get(ch);
  let ris = null; const A = mpTrova(a.da), B = mpTrova(a.a), V = (a.via || []).map(mpTrova);
  const p = A && B && !V.some(v=>!v) ? mpLinPerc(a, [A.s, ...V.map(v=>v.s), B.s]) : null;
  if (p && p.km > 1) { const viaggi = [], dal = g === "treno" ? pvDalQuando(p, A.s, B.s) : 0;
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!/^turno\.v2\./.test(k)) continue; let t = null; try { t = JSON.parse(localStorage.getItem(k)); } catch(e) {}
      for (const x of (t && t.seq) || []) { if (x.u === a.u || x.stato !== "fatta" || !x.inizio || !x.fine || gruppo(x.tipo) !== g || +D(x.fine) <= dal || mpChiaveTratta(x) !== mpChiaveTratta(a) || (x.lin && a.lin && x.lin.k !== a.lin.k)) continue;
        const m = (D(x.fine) - D(x.inizio))/60000 - (x.fermo || 0), v = m > 0 ? p.km / m * 60 : 0; if (v >= 5 && v <= 160) viaggi.push([D(x.inizio), m]); } }
    const ult = viaggi.sort((x, y)=>y[0] - x[0]).slice(0, 10);
    if (ult.length) { const min = ult.reduce((s, x)=>s + x[1], 0) / ult.length; ris = {v: p.km / min * 60, n: ult.length, km: p.km, min}; } }
  mpVelCache.set(ch, ris); return ris;
}

// (19/12, Cesare) colori dei treni del turno: ogni numero di treno il suo colore (solo colori dei dati dello stile), scorta e vettura restano col loro
const MP_COL_TRENI = ["--c-treno", "--warn", "--c-acc", "--c-pa"];
function mpColori(T){ const nr = []; for (const t of T) if (t.g === "treno") { const k = t.a.treno || "#" + t.idx; if (!nr.includes(k)) nr.push(k); t.col = MP_COL_TRENI[nr.indexOf(k) % MP_COL_TRENI.length]; } }
// (19/12, Cesare) tratte che passano sullo stesso tratto (anche su binari paralleli): per ogni segmento, l'elenco delle tratte vicine (entro ~60 m)
// e la stessa direzione; nel disegno si affiancano in quest'ordine
function mpVicine(T){ const V = T.filter(t=>t.pts), C = 400, gr = new Map();
  V.forEach(t=>{ for (let i = 2; i < t.pts.length; i += 2) { const x0 = Math.min(t.pts[i-2], t.pts[i]), x1 = Math.max(t.pts[i-2], t.pts[i]), y0 = Math.min(t.pts[i-1], t.pts[i+1]), y1 = Math.max(t.pts[i-1], t.pts[i+1]);
    for (let cx = Math.floor(x0/C); cx <= Math.floor(x1/C); cx++) for (let cy = Math.floor(y0/C); cy <= Math.floor(y1/C); cy++) { const k = cx + "," + cy; (gr.get(k) || gr.set(k, []).get(k)).push([t, i]); } } });
  for (const t of V) { t.vic = []; t.vs = []; const sc = 1/Math.cos(mpLat(t.pts[1])*Math.PI/180), lim = 60*sc;
    for (let i = 2; i < t.pts.length; i += 2) { const mx = (t.pts[i-2] + t.pts[i])/2, my = (t.pts[i-1] + t.pts[i+1])/2, ang = Math.atan2(t.pts[i+1] - t.pts[i-1], t.pts[i] - t.pts[i-2]), L = [t], sg = new Map([[t, 1]]);
      for (const [u, h] of gr.get(Math.floor(mx/C) + "," + Math.floor(my/C)) || []) { if (u === t || L.includes(u)) continue;
        const ax = u.pts[h-2], ay = u.pts[h-1], dx = u.pts[h] - ax, dy = u.pts[h+1] - ay, l2 = dx*dx + dy*dy, q = l2 ? Math.max(0, Math.min(1, ((mx - ax)*dx + (my - ay)*dy)/l2)) : 0;
        if (Math.hypot(mx - ax - q*dx, my - ay - q*dy) > lim) continue;
        const da = Math.abs(Math.sin(Math.atan2(dy, dx) - ang)); if (da > 0.5) continue; L.push(u); sg.set(u, Math.cos(Math.atan2(dy, dx) - ang) >= 0 ? 1 : -1); }
      L.sort((a, b)=>T.indexOf(a) - T.indexOf(b)); t.vic.push(L); t.vs.push(sg.get(L[0])); } } } // vs: verso rispetto alla prima della lista, così ognuna resta sempre dallo stesso lato
// (19/12, Cesare) STIMA D'ARRIVO CON LA POSIZIONE, dal 23/12 solo in Simulazione: nell'Attività in corso (treno, scorta, vettura) il tasto "Stima con la posizione" accende la posizione finta
// finché l'app è aperta: la posizione si proietta sul percorso della tratta, i km che mancano / velocità (media reale, o quella
// tenuta finora, o quella del programmato) danno l'arrivo. Si spegne da solo a schermo spento, a fine attività o col tasto. Niente viene salvato.
const MPG = {id:null, u:null, fix:null, err:"", perc:new Map()};
function mpGpsStimaAvvia(a){
  if (!GEO) return;
  if (MPG.id != null) mpGpsStimaFerma(); MPG.u = a.u; MPG.err = ""; if (!MP.rete) mpCarica().catch(()=>{});
  MPG.id = GEO.watchPosition(p=>{ const c = p.coords; MPG.err = ""; MPG.fix = {x:mpX(c.longitude), y:mpY(c.latitude), lat:c.latitude, acc:c.accuracy || 0, t:Date.now()}; mpMiniGps(); try { renderTutto(); } catch(e) {} },
    e=>{ MPG.err = e.code === 1 ? "Posizione non permessa." : e.code === 3 ? "Segnale GPS assente: la posizione riprende da sola appena torna." : "Posizione non disponibile: il GPS del telefono è spento?"; if (e.code === 1) mpGpsStimaFerma(); try { renderTutto(); } catch(x) {} },
    {enableHighAccuracy:true, maximumAge:15000, timeout:60000});
}
function mpGpsStimaFerma(){ if (MPG.id != null) { try { GEO.clearWatch(MPG.id); } catch(e) {} } MPG.id = null; MPG.fix = null; MPG.u = null; }
document.addEventListener("visibilitychange", ()=>{ if (document.hidden && MPG.id != null) { mpGpsStimaFerma(); MPG.err = "Posizione spenta a schermo spento: riaccendila quando riapri."; } });
function mpGpsResto(c, now, vel, dur, el, ferm){
  if (MPG.id == null || MPG.u !== c.u || !MPG.fix || Date.now() - MPG.fix.t > 180000 || !MP || !MP.rete) return null;
  const ch = mpChiaveTratta(c) + "|" + mpLinChiave(c); let P = MPG.perc.get(ch);
  if (P === undefined) { const A = mpTrova(c.da), B = mpTrova(c.a), V = (c.via || []).map(mpTrova); P = A && B && !V.some(v=>!v) ? mpLinPerc(c, [A.s, ...V.map(v=>v.s), B.s]) : null; MPG.perc.set(ch, P); }
  if (!P || P.pts.length < 4) return null;
  const f = MPG.fix, cl = Math.cos(f.lat*Math.PI/180); let best = null, cum = 0, tot = 0;
  for (let i = 2; i < P.pts.length; i += 2) { const ax = P.pts[i-2], ay = P.pts[i-1], dx = P.pts[i] - ax, dy = P.pts[i+1] - ay, l2 = dx*dx + dy*dy, l = Math.sqrt(l2) * cl;
    const t = l2 ? Math.max(0, Math.min(1, ((f.x - ax)*dx + (f.y - ay)*dy)/l2)) : 0, d = Math.hypot(f.x - ax - t*dx, f.y - ay - t*dy) * cl;
    if (!best || d < best.d) best = {d, fatto: cum + t*l}; cum += l; }
  tot = cum; if (!best || best.d > 2000) return {fuori:true};
  const resto = Math.max(0, tot - best.fatto) / 1000, fatto = best.fatto / 1000, att = el - ferm;
  const v = vel ? vel.v : fatto > 3 && att > 5 ? fatto / att * 60 : dur ? (tot/1000) / dur * 60 : null;
  if (!v || v < 5) return {resto};
  return {resto, v, rem: Math.max(0, resto / v * 60 - (Date.now() - f.t)/60000)};
}
function mpGpsTasto(a){ let b = $("bGpsS"), n = $("gpsN");
  if (!b) { b = document.createElement("button"); b.type = "button"; b.className = "sm"; b.id = "bGpsS"; n = document.createElement("p"); n.className = "hint"; n.id = "gpsN"; $("st").after(b, n);
    b.addEventListener("click", ()=>{ const x = S && S.seq && S.seq[sel]; if (!x) return; if (MPG.id != null && MPG.u === x.u) mpGpsStimaFerma(); else mpGpsStimaAvvia(x); renderTutto(); }); }
  if (MPG.u && (!a || a.u === MPG.u) && a && a.stato !== "corso") mpGpsStimaFerma();
  const ok = GEO && a && a.stato === "corso" && ["treno","scorta","vettura"].includes(gruppo(a.tipo)) && a.da && a.a;
  b.hidden = !ok; n.hidden = !ok || !(MPG.err || (MPG.id != null && MPG.u === a.u));
  if (!ok) return; const on = MPG.id != null && MPG.u === a.u; b.classList.toggle("on", on);
  b.textContent = on ? "Posizione accesa: tocca per spegnere" : "Stima con la posizione";
  n.textContent = MPG.err || (on ? (MPG.fix ? "Arrivo stimato con la posizione (usata solo mentre l'app è aperta, non viene salvata)." : "Cerco la posizione…") : "");
}
// (19/12, Cesare) MAPPA PICCOLA NEL TURNO: in alto a destra nella scheda Turno, tutti i giri del turno con i colori dei treni.
// Toccandola si apre la Mappa su quel giorno. Si vede solo se il turno ha tratte riconosciute sulla mappa.
let mpMiniChiave = "", mpMiniFont = false;
// (25/12, Cesare) nomi delle località di origine e destino dei treni: ognuno nel posto più libero accanto al suo pallino, mai sopra un altro nome o un pallino
function mpMiniNomi(x, T, fermi, X, Y, W, H){
  x.font = "600 14px " + mpVar("--f-tit"); x.textBaseline = "middle"; x.textAlign = "left"; x.lineJoin = "round";
  if (!mpMiniFont && document.fonts) { mpMiniFont = true; document.fonts.load(x.font).then(()=>{ mpMiniChiave = ""; if (!$("mpMini").hidden) mpMini(); }).catch(()=>{}); } // il carattere può arrivare dopo la mappa
  const L = new Map(); for (const t of T) if (t.a.tipo === "Treno") for (const s of [t.A.s, t.B.s]) if (!L.has(s.nome)) L.set(s.nome, s);
  const pal = fermi.map(s=>[X(s.x) - 6, Y(s.y) - 6, 12, 12]), linee = [], messi = [], tocca = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
  for (const t of T) for (let i = 0; i + 3 < t.pts.length; i += 2) { const ax = X(t.pts[i]), ay = Y(t.pts[i+1]), bx = X(t.pts[i+2]), by = Y(t.pts[i+3]), n = Math.ceil(Math.hypot(bx - ax, by - ay)/4) || 1; for (let j = 0; j < n; j++) linee.push([ax + (bx - ax)*j/n, ay + (by - ay)*j/n]); }
  for (const s of L.values()) { const px = X(s.x), py = Y(s.y), h = 16; let tx = s.nome; while (tx.length > 4 && x.measureText(tx).width > W - 24) tx = tx.replace(/…$/, "").slice(0, -1) + "…";
    const w = x.measureText(tx).width + 4; let m = null, mp = Infinity;
    for (let d = 8; d <= 56; d += 8) for (const [ux, uy] of [[1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]]) {
      let bx = ux > 0 ? px + (uy ? 6 : d) : ux < 0 ? px - w - (uy ? 6 : d) : px - w/2, by = uy < 0 ? py - h - d + 4 : uy > 0 ? py + d - 4 : py - h/2; bx = Math.max(4, Math.min(W - w - 4, bx)); if (by < 3 || by + h > H - 3) continue;
      const r = [bx, by, w, h]; if (messi.some(q=>tocca(r, q)) || pal.some(q=>tocca(r, q))) continue;
      const v = d + linee.filter(q=>q[0] > bx && q[0] < bx + w && q[1] > by && q[1] < by + h).length*3; if (v < mp) { mp = v; m = r; } }
    if (!m) continue; messi.push(m); x.lineWidth = 4; x.strokeStyle = mpVar("--bg"); x.strokeText(tx, m[0] + 2, m[1] + h/2 + 1); x.fillStyle = mpVar("--ink"); x.fillText(tx, m[0] + 2, m[1] + h/2 + 1); }
  x.canvas._nomi = messi.length + "/" + L.size; }
function mpMini(){ const cv = $("mpMini"); if (!cv) return;
  if (!S || !S.data || !S.seq) { cv.hidden = true; return; }
  if (!MP.rete) { cv.hidden = true; if (S.seq.some(a=>a.da && a.a && a.da !== a.a)) mpCarica().then(()=>{ if (location.hash === "#mappa") return; mpMiniChiave = ""; mpMini(); }).catch(()=>{}); return; }
  const T = mpTratte(S.data).filter(t=>t.pts); if (!T.length) { cv.hidden = true; return; }
  mpColori(T); mpVicine(T);
  cv.hidden = false; const ch = S.data + "|" + cv.clientWidth + "x" + cv.clientHeight + "|" + T.map(t=>t.idx + ":" + t.km).join(","); if (ch === mpMiniChiave && cv.width) { mpMiniGps(); return; } mpMiniChiave = ch;
  const R = MP.rete, dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 144, H = cv.clientHeight || 144; cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr);
  const b = mpBoxTratte(T), V = mpAdatta(b, W, H, 20); V.s = Math.min(V.s, 0.05);
  const x = cv.getContext("2d"), X = px => (px - V.cx)*V.s + W/2, Y = py => H/2 - (py - V.cy)*V.s, wx0 = V.cx - W/2/V.s, wx1 = V.cx + W/2/V.s, wy0 = V.cy - H/2/V.s, wy1 = V.cy + H/2/V.s;
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = mpVar("--bg"); x.fillRect(0, 0, W, H);
  if (MP.cont) { x.beginPath(); for (const a of MP.cont.terra) { for (let i = 0; i < a.length; i += 2) { if (i) x.lineTo(X(a[i]), Y(a[i+1])); else x.moveTo(X(a[i]), Y(a[i+1])); } x.closePath(); } x.fillStyle = mpVar("--s1"); x.fill("evenodd");
    x.beginPath(); for (const a of MP.cont.laghi) { for (let i = 0; i < a.length; i += 2) { if (i) x.lineTo(X(a[i]), Y(a[i+1])); else x.moveTo(X(a[i]), Y(a[i+1])); } x.closePath(); } x.fillStyle = mpVar("--bg"); x.fill(); }
  x.beginPath(); for (const e of R.E) { if ((e.cls & 192) || e.x1 < wx0 || e.x0 > wx1 || e.y1 < wy0 || e.y0 > wy1) continue; let lx = X(R.P[2*e.o]), ly = Y(R.P[2*e.o+1]); x.moveTo(lx, ly);
    for (let h = 1; h < e.n; h++) { const a = e.o + h, px = X(R.P[2*a]), py = Y(R.P[2*a+1]); if (h < e.n - 1 && Math.abs(px - lx) + Math.abs(py - ly) < 2) continue; x.lineTo(px, py); lx = px; ly = py; } }
  x.strokeStyle = mpVar("--line"); x.lineWidth = 1; x.stroke();
  const LW = 3; x.lineCap = "round";
  for (const t of T) { x.strokeStyle = mpCol(t.col || MP_GR[t.g]); x.lineWidth = LW; x.setLineDash(t.retta ? [4, 3] : []);
    for (let i = 2; i < t.pts.length; i += 2) { const [ax, ay, bx, by] = mpScosta(t, i, X, Y, LW + 4); x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); } }
  x.setLineDash([]); const fermi = new Set(); for (const t of T) { fermi.add(t.A.s); fermi.add(t.B.s); }
  { const F = [...fermi].map(s=>[X(s.x), Y(s.y)]); cv._frecce = T.flatMap(t=>mpFrecce(x, t, X, Y, W, H, LW + 4, 60, 6.5, mpVar("--bg"), F)); }
  for (const s of fermi) { x.beginPath(); x.arc(X(s.x), Y(s.y), 3.5, 0, 7); x.fillStyle = mpVar("--ink"); x.fill(); x.lineWidth = 1.5; x.strokeStyle = mpVar("--bg"); x.stroke(); }
  mpMiniNomi(x, T, [...fermi], X, Y, W, H);
  const f = document.createElement("canvas"); f.width = cv.width; f.height = cv.height; f.getContext("2d").drawImage(cv, 0, 0); mpMiniF = {f, V, W, H, dpr, p:""}; mpMiniGps(); }
/* (22/12, Cesare) MAPPA PICCOLA: puntino della posizione stimata dagli orari (in Simulazione quella finta, se accesa). Fuori dal riquadro: puntino vuoto sul bordo, dalla parte giusta. */
let mpMiniF = null;
function mpGpsViva(){ if (MP.gpsId != null && MP.gps) return MP.gps; const og = Date.now(), ok = (g, n) => g && og - g.t >= 0 && og - g.t < n; return MPG.id != null && ok(MPG.fix, 180000) ? MPG.fix : ok(MP.gps1, 120000) ? MP.gps1 : null; }
function mpMiniGps(){ const cv = $("mpMini"), F = mpMiniF; if (!cv || cv.hidden || !F || F.f.width !== cv.width) return; const g = mpGpsViva() || (S && S.data ? mpPosStima(S.data) : null); let p = null;
  if (g) { const px = (g.x - F.V.cx)*F.V.s + F.W/2, py = F.H/2 - (g.y - F.V.cy)*F.V.s, qx = Math.max(8, Math.min(F.W - 8, px)), qy = Math.max(8, Math.min(F.H - 8, py)); p = [Math.round(qx*2)/2, Math.round(qy*2)/2, Math.hypot(px - qx, py - qy) > 8]; }
  const ch = String(p); if (ch === F.p) return; F.p = ch; const x = cv.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(F.f, 0, 0); cv.setAttribute("aria-label", "Apri la mappa turno" + (p ? ". Posizione visibile" : "")); if (!p) return;
  x.setTransform(F.dpr, 0, 0, F.dpr, 0, 0); x.setLineDash([]); x.beginPath(); x.arc(p[0], p[1], 5, 0, 7); x.fillStyle = mpVar(p[2] ? "--bg" : "--acc"); x.fill(); x.lineWidth = 2; x.strokeStyle = mpVar(p[2] ? "--acc" : "--bg"); x.stroke(); }
window.addEventListener("resize", ()=>{ try { if (!$("mpMini").hidden) mpMini(); } catch(e) {} }); // larga come lo schermo: girando il telefono si ridisegna
{ const cv = $("mpMini"); if (cv) cv.addEventListener("click", ()=>{ if (!S || !S.data) return; MP.turno = S.data; MP.giorno = S.data; MP.vista = null; MP.sel = null; location.hash = "mappa"; }); } // (20/12, Cesare) la mappa del turno si apre dal Turno

// (19/12, Cesare) IMPOSTAZIONI › MAPPA: base operativa, km di rete caricati intorno, località preferite. Si salvano col Salva delle impostazioni.
